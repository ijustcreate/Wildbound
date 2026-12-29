import threading, os, pathlib, contextlib, http.server, ssl, tempfile, subprocess
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).parent
class App(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  p=self.path.split('?')[0]
  prefix='/Wildbound/alpha/link-play/'
  if p.startswith(prefix):
   loc=root/p[len(prefix):]
   if loc.is_dir(): loc=loc/'index.html'
   if loc.is_file():
    b=loc.read_bytes(); self.send_response(200); self.send_header('Content-Type',{'.html':'text/html','.css':'text/css','.js':'text/javascript'}[loc.suffix]);self.end_headers();self.wfile.write(b);return
  if p.endswith('/golden-spiral.png'): self.send_response(204);self.end_headers();return
  self.send_error(404)
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),App);ssl_context=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);cert_dir=tempfile.TemporaryDirectory(prefix='wildbound-link-play-tls-');cert=pathlib.Path(cert_dir.name)/'cert.pem';key=pathlib.Path(cert_dir.name)/'key.pem';subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',str(key),'-out',str(cert)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);ssl_context.load_cert_chain(cert,key);server.socket=ssl_context.wrap_socket(server.socket,server_side=True);threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[]
def check(v,label):
 assert v,label
 checks.append(label)
with sync_playwright() as pw:
 browser=pw.webkit.launch(executable_path=os.environ.get('WEBKIT_EXECUTABLE') or None,headless=True)
 for size in [(720,480),(390,844),(1280,800)]:
  context=browser.new_context(viewport={'width':size[0],'height':size[1]},is_mobile=(size[0]==390),has_touch=(size[0]==390),device_scale_factor=1,ignore_https_errors=True)
  page=context.new_page();errors=[]; requests=[]; page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  base=f'https://127.0.0.1:{server.server_port}/Wildbound/alpha/link-play/'
  page.goto(base);page.wait_for_url('**/v1/');page.wait_for_selector('#join-link');check(page.title()=='Wildbound · Local Link Play',f'{size} title and versioned route')
  check(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'{size} no horizontal overflow')
  check(len([r for r in requests if '127.0.0.1' not in r])==0,f'{size} no unsolicited network')
  page.fill('#join-link','http://evil.example:9999/join');page.click('button[type=submit]');check(page.locator('#status').inner_text().startswith('Use the local PC'),f'{size} rejects public host')
  check(page.locator('#join-link').get_attribute('aria-invalid')=='true',f'{size} input error announced')
  check(page.evaluate("document.querySelector('footer a').href.endsWith('/Wildbound/alpha/')"),f'{size} regular alpha link retained')
  target='http://192.168.4.5:12345/join';token='#0123456789abcdef0123456789abcdef'
  page.route(target,lambda route:route.fulfill(status=200,content_type='text/html',body='<title>Test LAN host</title><h1>Host ready</h1>'))
  page.fill('#join-link',target+token);page.click('button[type=submit]');page.wait_for_url(target+token)
  check(page.url==target+token and page.title()=='Test LAN host',f'{size} exact top-level user-initiated navigation')
  check(not errors,f'{size} no uncaught JS errors')
  context.close()
 browser.close()
server.shutdown();cert_dir.cleanup();print(f'PASS {len(checks)} real WebKit HTTPS-to-LAN navigation checks:');print('\n'.join(checks))
