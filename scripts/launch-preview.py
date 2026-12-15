"""Run the unpacked playtest on this computer. Python 3.8 or newer."""
import http.server, functools, pathlib, webbrowser, sys
root=pathlib.Path(__file__).resolve().parent/'www'
if not (root/'index.html').is_file():
    sys.exit('Extract the entire archive before running this launcher.')
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'application/javascript','.webp':'image/webp','.ogg':'audio/ogg','.woff2':'font/woff2'}
    def log_message(self,*args):
        pass
demo='--demo' in sys.argv
port=8451 if demo else 8450
handler=functools.partial(Handler,directory=str(root))
try:
    http.server.ThreadingHTTPServer.request_queue_size=128; server=http.server.ThreadingHTTPServer(('127.0.0.1',port),handler)
except OSError as error:
    sys.exit('Unable to start the local game server. Close any previous session and retry. '+str(error))
with server:
    url=f'http://127.0.0.1:{port}/'+('demo.html' if demo else '')
    print('Reign 1450  |  '+url+'  |  Press Ctrl+C to close the server.',flush=True)
    if '--no-browser' not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
