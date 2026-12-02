from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path.split('?')[0] in ['/world','/']:self.path='/2029.html'
  return super().do_GET()
 def log_message(self,*args):pass
ThreadingHTTPServer(('127.0.0.1',4180),Handler).serve_forever()
