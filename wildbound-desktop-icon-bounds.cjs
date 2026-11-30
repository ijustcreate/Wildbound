const { execFile } = require('node:child_process');

const query = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, WindowsBase, Accessibility
$accessibility = [Accessibility.IAccessible].Assembly.Location
Add-Type -ReferencedAssemblies $accessibility -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Accessibility;

public static class WildboundDesktopIconView {
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr FindWindow(string className, string windowName);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string className, string windowName);
    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")]
    private static extern bool SetProcessDpiAwarenessContext(IntPtr context);
    [DllImport("oleacc.dll")]
    private static extern int AccessibleObjectFromWindow(IntPtr window, uint objectId, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IAccessible value);
    [DllImport("oleacc.dll")]
    private static extern int AccessibleChildren(IAccessible parent, int start, int count,
        [Out, MarshalAs(UnmanagedType.LPArray, ArraySubType=UnmanagedType.Struct, SizeParamIndex=2)] object[] children, out int received);

    private static IntPtr IconsIn(IntPtr shell) {
        if (shell == IntPtr.Zero) return IntPtr.Zero;
        IntPtr view = FindWindowEx(shell, IntPtr.Zero, "SHELLDLL_DefView", null);
        if (view == IntPtr.Zero) return IntPtr.Zero;
        IntPtr icons = FindWindowEx(view, IntPtr.Zero, "SysListView32", null);
        return icons != IntPtr.Zero && IsWindowVisible(icons) ? icons : IntPtr.Zero;
    }

    public static IntPtr FindVisibleView() {
        try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch (EntryPointNotFoundException) {}
        IntPtr icons = IconsIn(FindWindow("Progman", null));
        if (icons != IntPtr.Zero) return icons;
        IntPtr worker = IntPtr.Zero;
        while ((worker = FindWindowEx(IntPtr.Zero, worker, "WorkerW", null)) != IntPtr.Zero) {
            icons = IconsIn(worker);
            if (icons != IntPtr.Zero) return icons;
        }
        return IntPtr.Zero;
    }

    public sealed class IconRectangle {
        public int x { get; set; }
        public int y { get; set; }
        public int width { get; set; }
        public int height { get; set; }
    }

    public static IconRectangle[] ReadLegacyBounds(IntPtr window) {
        Guid iid = typeof(IAccessible).GUID;
        IAccessible list;
        var result = new List<IconRectangle>();
        if (AccessibleObjectFromWindow(window, 0xFFFFFFFC, ref iid, out list) < 0 || list == null) return result.ToArray();
        int count = Math.Min(list.accChildCount, 512);
        if (count <= 0) return result.ToArray();
        var children = new object[count];
        int received;
        if (AccessibleChildren(list, 0, count, children, out received) < 0) return result.ToArray();
        for (int i = 0; i < received; i++) {
            try {
                IAccessible item = children[i] as IAccessible;
                object id = item != null ? (object)0 : children[i];
                if (item == null) item = list;
                object state = item.get_accState(id);
                if (state is int && ((int)state & 0x18000) != 0) continue;
                int x, y, width, height;
                item.accLocation(out x, out y, out width, out height, id);
                if (width >= 8 && height >= 8) result.Add(new IconRectangle { x=x, y=y, width=width, height=height });
            } catch (COMException) {}
        }
        return result.ToArray();
    }
}
'@
$window = [WildboundDesktopIconView]::FindVisibleView()
$boxes = @()
if ($window -ne [IntPtr]::Zero) {
    $icons = [System.Windows.Automation.AutomationElement]::FromHandle($window)
    $kind = [System.Windows.Automation.AutomationElement]::ControlTypeProperty
    $listItem = [System.Windows.Automation.ControlType]::ListItem
    $itemCondition = New-Object System.Windows.Automation.PropertyCondition($kind, $listItem)
    $items = $icons.FindAll([System.Windows.Automation.TreeScope]::Children, $itemCondition)
    $boxes = @(for ($index = 0; $index -lt [Math]::Min($items.Count, 512); $index++) {
        try {
            $item = $items[$index].Current
            $bounds = $item.BoundingRectangle
            if (!$item.IsOffscreen -and !$bounds.IsEmpty -and $bounds.Width -ge 8 -and $bounds.Height -ge 8) {
                [pscustomobject]@{
                    x = [int][Math]::Round($bounds.X)
                    y = [int][Math]::Round($bounds.Y)
                    width = [int][Math]::Round($bounds.Width)
                    height = [int][Math]::Round($bounds.Height)
                }
            }
        } catch [System.Windows.Automation.ElementNotAvailableException] {}
    })
    if ($boxes.Count -eq 0) {
        # Explorer can expose icon children through Active Accessibility even when its UIA list has no children.
        $boxes = @([WildboundDesktopIconView]::ReadLegacyBounds($window))
    }
}
ConvertTo-Json -InputObject $boxes -Compress
`;
const encodedQuery = Buffer.from(query, 'utf16le').toString('base64');
const refreshInterval = 6500;

function readDesktopIconPixels() {
  return new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Mta', '-EncodedCommand', encodedQuery],
      { windowsHide: true, timeout: 5000, maxBuffer: 128 * 1024 }, (error, stdout) => {
        if (error) return resolve(null);
        try {
          const results = JSON.parse(stdout);
          resolve(Array.isArray(results) ? results : null);
        } catch {
          resolve(null);
        }
      });
  });
}

function desktopIconDips(screen, boxes) {
  return boxes.flatMap(rect => {
    if (!['x', 'y', 'width', 'height'].every(key => Number.isInteger(rect?.[key])) ||
        rect.width < 8 || rect.height < 8 || rect.width > 800 || rect.height > 800) return [];
    const dip = screen.screenToDipRect(null, rect);
    return dip.width > 0 && dip.height > 0 ? [dip] : [];
  });
}

function createDesktopIconBounds(screen, changed, read = readDesktopIconPixels) {
  let current = [], sampledAt = -Infinity, pending = null, disposed = false;
  return {
    get rectangles() { return current; },
    refresh() {
      if (disposed || pending || Date.now() - sampledAt < refreshInterval) return pending;
      sampledAt = Date.now();
      pending = (async () => {
        try {
          const boxes = await read();
          if (disposed || boxes === null) return;
          const next = desktopIconDips(screen, boxes);
          if (JSON.stringify(next) === JSON.stringify(current)) return;
          current = next;
          changed(current);
        } catch {
          // Keep the current bounds if Windows Explorer is restarting.
        } finally {
          pending = null;
        }
      })();
      return pending;
    },
    dispose() { disposed = true; },
  };
}

module.exports = { createDesktopIconBounds, desktopIconDips, readDesktopIconPixels };
