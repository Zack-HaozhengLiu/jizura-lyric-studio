# -*- coding: utf-8 -*-
"""JIZURA 本地预览服务器（放在项目根目录，双击「启动本地预览.bat」即可）。

为什么需要它
    直接用浏览器打开 index.html 是 file:// 协议，Chrome 会以安全策略拒绝读取
    本地字体文件（fonts/ 下的 ttf/otf），字体列表里的自定义字体就会全部回退成
    系统宋体。通过 http://127.0.0.1 访问与线上环境一致，字体、音频、脚本都能
    正常加载，也方便后续新增页面或改完代码后刷新即生效。

功能
    - 以本脚本所在目录为网站根目录：四个语言页面、fonts/、sitemap.xml 都可访问
    - 端口被占用时自动顺延，挑一个空闲端口
    - 启动后自动打开浏览器（默认简体中文页面）
    - 显式声明字体与脚本的 MIME 类型（Windows 注册表常把 .js 识别成 text/plain）
    - 禁用缓存：改完 src/ 重新 build 后，刷新页面就能看到最新效果
    - 只监听 127.0.0.1，不对局域网开放

用法
    python serve.py                 默认从 8765 起找端口，自动开浏览器
    python serve.py --port 9000     指定起始端口
    python serve.py --no-open       不自动打开浏览器
    python serve.py --path en/      启动后打开英文页面
"""
import argparse
import os
import socket
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

BASE = os.path.dirname(os.path.abspath(__file__))
PAGES = [
    ("日本語", "/"),
    ("English", "/en/"),
    ("繁體中文", "/zh-hant/"),
    ("简体中文", "/zh-hans/"),
]


class Handler(SimpleHTTPRequestHandler):
    """静态文件处理：补齐字体 MIME、禁用缓存、精简日志。"""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".ttf": "font/ttf",
        ".otf": "font/otf",
        ".woff": "font/woff",
        ".woff2": "font/woff2",
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".mp4": "video/mp4",
    }

    def end_headers(self):
        # 开发预览：永远取最新文件，避免改了代码却看到旧页面
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        # 只打印 4xx/5xx，正常请求不刷屏
        code = str(args[1]) if len(args) > 1 else ""
        if code.startswith(("4", "5")):
            sys.stderr.write("  [%s] %s\n" % (code, args[0]))


def pick_port(start):
    """从 start 开始找一个没被占用的端口。"""
    for port in range(start, start + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    raise RuntimeError("找不到可用端口（%d-%d 都被占用）" % (start, start + 49))


def main():
    try:
        # 双击运行时立即输出每一行，避免缓冲让窗口看起来"没反应"
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="JIZURA 本地预览服务器")
    ap.add_argument("--port", type=int, default=8765, help="起始端口，默认 8765")
    ap.add_argument("--no-open", action="store_true", help="不自动打开浏览器")
    ap.add_argument("--path", default="zh-hans/", help="启动后打开的页面路径")
    args = ap.parse_args()

    if not os.path.exists(os.path.join(BASE, "index.html")):
        print("未找到 index.html，请先运行 build.py 生成页面。")
        return 1

    port = pick_port(args.port)
    handler = partial(Handler, directory=BASE)
    httpd = ThreadingHTTPServer(("127.0.0.1", port), handler)

    print("JIZURA 本地预览已启动")
    print("  根目录: %s" % BASE)
    print("  地址:")
    for name, path in PAGES:
        print("    %-8s http://127.0.0.1:%d%s" % (name, port, path))
    print("  按 Ctrl+C 停止服务\n")

    url = "http://127.0.0.1:%d/%s" % (port, args.path.lstrip("/"))
    if not args.no_open:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
