const {spawn} = require('node:child_process');
const {createHmac, randomBytes} = require('node:crypto');
const {createInterface} = require('node:readline');

const SAMPLE_MS = 250;
const WINDOW_LIMIT = 128;

// Windows gives the game only visible frame bounds. Never request window titles,
// images, accessibility contents, or paths from another application.
const query = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class WildboundDesktopFrames {
    private delegate bool WindowVisitor(IntPtr window, IntPtr unused);
    [StructLayout(LayoutKind.Sequential)]
    private struct Rect { public int left, top, right, bottom; }

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(WindowVisitor callback, IntPtr unused);
    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")]
    private static extern IntPtr GetShellWindow();
    [DllImport("user32.dll")]
    private static extern IntPtr GetDesktopWindow();
    [DllImport("user32.dll")]
    private static extern int GetWindowLong(IntPtr window, int index);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr window, StringBuilder name, int maximum);
    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")]
    private static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out Rect rect, int bytes);
    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out int value, int bytes);

    private static readonly HashSet<string> ShellClasses = new HashSet<string> {
        "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "TaskSwitcherWnd", "MultitaskingViewFrame"
    };

    public sealed class Frame {
        public string key { get; set; }
        public int x { get; set; }
        public int y { get; set; }
        public int width { get; set; }
        public int height { get; set; }
    }

    public static Frame[] Read(uint owner, int limit) {
        try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch (EntryPointNotFoundException) {}
        var result = new List<Frame>();
        IntPtr shell = GetShellWindow(), desktop = GetDesktopWindow();
        var name = new StringBuilder(150);
        EnumWindows(delegate(IntPtr window, IntPtr unused) {
            if (window == shell || window == desktop || !IsWindowVisible(window) || IsIconic(window)) return true;
            uint process;
            if (GetWindowThreadProcessId(window, out process) == 0 || process == owner) return true;
            const int ExToolWindow = 0x80, ExNoActivate = 0x08000000;
            if ((GetWindowLong(window, -20) & (ExToolWindow | ExNoActivate)) != 0) return true;
            name.Length = 0;
            if (GetClassName(window, name, name.Capacity) > 0 && ShellClasses.Contains(name.ToString())) return true;
            int cloaked;
            if (DwmGetWindowAttribute(window, 14, out cloaked, sizeof(int)) == 0 && cloaked != 0) return true;
            Rect rect;
            if (DwmGetWindowAttribute(window, 9, out rect, Marshal.SizeOf(typeof(Rect))) != 0 && !GetWindowRect(window, out rect)) return true;
            int width = rect.right - rect.left, height = rect.bottom - rect.top;
            if (width < 25 || height < 25 || width > 32768 || height > 32768) return true;
            result.Add(new Frame { key = window.ToInt64().ToString("x") + "-" + process, x = rect.left, y = rect.top, width = width, height = height });
            return result.Count < limit;
        }, IntPtr.Zero);
        return result.ToArray();
    }
}
'@
$previous = $null
while ($true) {
    $frames = @([WildboundDesktopFrames]::Read(${process.pid}, ${WINDOW_LIMIT}))
    $sample = ConvertTo-Json -InputObject $frames -Compress
    if ($sample -cne $previous) {
        [Console]::WriteLine($sample)
        $previous = $sample
    }
    Start-Sleep -Milliseconds ${SAMPLE_MS}
}
`;
const encodedQuery = Buffer.from(query, 'utf16le').toString('base64');

function openSampler() {
  return spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encodedQuery], {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

function projectWindowBounds(screen, frames, salt) {
  const displays = screen.getAllDisplays();
  return frames.slice(0, WINDOW_LIMIT).flatMap(frame => {
    const {key, x, y, width, height} = frame || {};
    if (typeof key !== 'string' || !/^[0-9a-f]+-[0-9]+$/.test(key) ||
        ![x,y,width,height].every(Number.isSafeInteger) || width < 25 || height < 25 || width > 32768 || height > 32768) return [];
    const dip = screen.screenToDipRect(null, {x,y,width,height});
    if (dip.width <= 0 || dip.height <= 0 || !displays.some(({bounds}) =>
      dip.x < bounds.x + bounds.width && dip.x + dip.width > bounds.x &&
      dip.y < bounds.y + bounds.height && dip.y + dip.height > bounds.y)) return [];
    const id = createHmac('sha256', salt).update(key).digest('hex').slice(0, 20);
    return [{id, x: dip.x, y: dip.y, width: dip.width, height: dip.height}];
  });
}

function createDesktopWindowBounds(screen, changed, open = openSampler) {
  const salt = randomBytes(24);
  let running = null, raw = [], current = [], retry = null, active = false, disposed = false;
  const project = () => {
    const next = projectWindowBounds(screen, raw, salt);
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    current = next;
    changed(current);
  };
  const sample = () => {
    if (!active || disposed || running) return;
    const child = open();
    running = child;
    const reader = createInterface({input: child.stdout, crlfDelay: Infinity});
    reader.on('line', text => {
      if (running !== child || text.length > WINDOW_LIMIT * 150) return;
      try {
        const frames = JSON.parse(text);
        if (!Array.isArray(frames)) return;
        raw = frames;
        project();
      } catch {
        // A transient compositor or display change can invalidate one sample.
      }
    });
    const restart = () => {
      reader.close();
      if (running !== child) return;
      running = null;
      if (active && !disposed) retry = setTimeout(sample, 1500);
    };
    child.once('error', restart);
    child.once('close', restart);
  };
  const stop = () => {
    clearTimeout(retry);
    const child = running;
    running = null;
    child?.kill();
  };
  return {
    get rectangles() { return current; },
    refreshProjection: project,
    setActive(wanted) {
      if (disposed || wanted === active) return;
      active = wanted;
      if (active) sample();
      else {
        stop();
        raw = [];
        project();
      }
    },
    dispose() {
      disposed = true;
      stop();
    },
  };
}

module.exports = {createDesktopWindowBounds, projectWindowBounds};
