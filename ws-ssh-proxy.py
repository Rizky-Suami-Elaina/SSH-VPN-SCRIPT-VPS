import socket
import threading
def forward(src, dst):
    try:
        while True:
            data = src.recv(4096)
            if not data:
                break
            dst.sendall(data)
    except OSError:
        pass
    finally:
        try:
            dst.shutdown(socket.SHUT_WR)
        except OSError:
            pass
def handle(client):
    try:
        data = b""
        while b"\r\n\r\n" not in data:
            chunk = client.recv(4096)
            if not chunk:
                client.close()
                return
            data += chunk
            if len(data) > 8192:
                client.close()
                return
        head, rest = data.split(b"\r\n\r\n", 1)
        headers = {}
        for line in head.decode("iso-8859-1", "ignore").split("\r\n")[1:]:
            if ":" in line:
                key, value = line.split(":", 1)
                headers[key.strip().lower()] = value.strip()
        if headers.get("upgrade", "").lower() == "websocket" and headers.get("x-pass") == "VzGgY1":
            client.sendall(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n")
            ssh = socket.create_connection(("127.0.0.1", 22))
            try:
                with open("/root/ssh-manager/ws-proxy.map", "a") as f:
                    f.write(str(client.getpeername()[1]) + " " + str(ssh.getsockname()[1]) + chr(10))
            except OSError:
                pass
            if rest:
                ssh.sendall(rest)
            t1 = threading.Thread(target=forward, args=(client, ssh), daemon=True)
            t2 = threading.Thread(target=forward, args=(ssh, client), daemon=True)
            t1.start()
            t2.start()
            t1.join()
            t2.join()
            ssh.close()
        else:
            client.sendall(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n")
    except OSError:
        pass
    finally:
        try:
            client.close()
        except OSError:
            pass
def main():
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", 8080))
    server.listen(100)
    while True:
        client, addr = server.accept()
        threading.Thread(target=handle, args=(client,), daemon=True).start()
if __name__ == "__main__":
    main()
