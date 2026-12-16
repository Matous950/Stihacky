import http.server
import os
import webbrowser
from socketserver import ThreadingMixIn


HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", "8080"))
ROOT = os.path.dirname(os.path.abspath(__file__))


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        print(format % args)


if __name__ == "__main__":
    os.chdir(ROOT)
    server = Server((HOST, PORT), Handler)
    url = f"http://localhost:{PORT}"
    print(f"Hra bezi na {url}")
    print("V Codespaces kliknete na Port 8080 a otevrete adresu ve prohlizeci.")

    if os.environ.get("CODESPACES") != "true":
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
