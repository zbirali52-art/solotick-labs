#!/usr/bin/env python3
"""
SoloTick Labs — YouTube Live TradingView Streamer (FFmpeg + Tkinter)
Streams your TradingView window or full screen directly to YouTube Live RTMP
using pre-installed FFmpeg (x11grab + libx264 + AAC/silent audio track).
"""

import os
import re
import signal
import subprocess
import threading
import time
import tkinter as tk
from tkinter import messagebox, ttk


YOUTUBE_RTMP_BASE = "rtmp://a.rtmp.youtube.com/live2/"


def find_tradingview_geometry():
    """Return (wid, x, y, w, h, title) for an open TradingView window via wmctrl -lG."""
    try:
        out = subprocess.check_output(["wmctrl", "-lG"], text=True, stderr=subprocess.DEVNULL)
        for line in out.splitlines():
            # Format: wid desktop x y w h host title
            parts = line.split(None, 7)
            if len(parts) == 8:
                title_l = parts[7].lower()
                if any(k in title_l for k in ("tradingview", "nifty", "banknifty", "zbbir")):
                    x = max(0, int(parts[2]))
                    y = max(0, int(parts[3]))
                    w = max(640, int(parts[4]) & ~1)
                    h = max(360, int(parts[5]) & ~1)
                    return parts[0], x, y, w, h, parts[7]
    except Exception:
        pass
    return None


def get_screen_size():
    """Detect primary screen resolution via xrandr."""
    try:
        out = subprocess.check_output(["xrandr", "--current"], text=True, stderr=subprocess.DEVNULL)
        m = re.search(r"current\s+(\d+)\s+x\s+(\d+)", out)
        if m:
            return int(m.group(1)) & ~1, int(m.group(2)) & ~1
    except Exception:
        pass
    return 1920, 1080


class YouTubeStreamerApp:
    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title("SoloTick Labs — YouTube Live Streamer")
        self.root.geometry("460x430")
        self.root.resizable(False, False)
        self.root.configure(bg="#060b18")

        self.process = None
        self.start_ts = None

        # Header
        tk.Label(
            root, text="SoloTick Labs • YouTube Streamer",
            font=("Sans", 14, "bold"), fg="#22d3ee", bg="#060b18"
        ).pack(pady=(16, 2))
        tk.Label(
            root, text="Stream TradingView® to YouTube Live via FFmpeg",
            font=("Sans", 9), fg="#94a3b8", bg="#060b18"
        ).pack(pady=(0, 14))

        # Stream Key Input
        frame = tk.Frame(root, bg="#060b18")
        frame.pack(fill="x", padx=24)

        tk.Label(
            frame, text="YouTube Stream Key (from YouTube Studio → Go Live):",
            font=("Sans", 9, "bold"), fg="#e2e8f0", bg="#060b18", anchor="w"
        ).pack(fill="x")

        self.key_var = tk.StringVar(value=os.environ.pop("SOLOTICK_STREAM_KEY", ""))
        self.key_entry = tk.Entry(
            frame, textvariable=self.key_var, show="•",
            font=("Monospace", 10), bg="#0f172a", fg="#f8fafc",
            insertbackground="#22d3ee", relief="flat", highlightthickness=1,
            highlightbackground="#334155", highlightcolor="#22d3ee"
        )
        self.key_entry.pack(fill="x", ipady=6, pady=(4, 10))

        # Capture Source
        tk.Label(
            frame, text="Capture Source:",
            font=("Sans", 9, "bold"), fg="#e2e8f0", bg="#060b18", anchor="w"
        ).pack(fill="x")
        self.source_var = tk.StringVar(value="tv_window")
        src_frame = tk.Frame(frame, bg="#060b18")
        src_frame.pack(fill="x", pady=(2, 10))
        tk.Radiobutton(
            src_frame, text="TradingView Window (auto-detect)", variable=self.source_var,
            value="tv_window", fg="#cbd5e1", bg="#060b18", selectcolor="#0f172a",
            activebackground="#060b18", activeforeground="#22d3ee"
        ).pack(anchor="w")
        tk.Radiobutton(
            src_frame, text="Full Screen (1920×1080)", variable=self.source_var,
            value="fullscreen", fg="#cbd5e1", bg="#060b18", selectcolor="#0f172a",
            activebackground="#060b18", activeforeground="#22d3ee"
        ).pack(anchor="w")

        # Quality & Audio
        opts_row = tk.Frame(frame, bg="#060b18")
        opts_row.pack(fill="x", pady=(0, 10))

        tk.Label(opts_row, text="Quality:", fg="#e2e8f0", bg="#060b18", font=("Sans", 9, "bold")).pack(side="left")
        self.quality_var = tk.StringVar(value="1080p30 (3500k)")
        ttk.Combobox(
            opts_row, textvariable=self.quality_var, state="readonly", width=18,
            values=["1080p30 (3500k)", "720p30 (2500k)"]
        ).pack(side="left", padx=(6, 14))

        self.audio_var = tk.BooleanVar(value=False)
        tk.Checkbutton(
            opts_row, text="Include Mic/Audio", variable=self.audio_var,
            fg="#cbd5e1", bg="#060b18", selectcolor="#0f172a",
            activebackground="#060b18", activeforeground="#10b981"
        ).pack(side="left")

        # Optional Watermark
        self.watermark_var = tk.BooleanVar(value=True)
        tk.Checkbutton(
            frame, text="Show @SoloTickLabs corner watermark (drawtext)", variable=self.watermark_var,
            fg="#94a3b8", bg="#060b18", selectcolor="#0f172a",
            activebackground="#060b18", activeforeground="#22d3ee"
        ).pack(anchor="w", pady=(0, 12))

        # Status
        self.status_lbl = tk.Label(
            root, text="Ready — paste your YouTube Stream Key to go live",
            font=("Sans", 10, "bold"), fg="#10b981", bg="#060b18"
        )
        self.status_lbl.pack(pady=(2, 10))

        # Action Buttons
        btn_row = tk.Frame(root, bg="#060b18")
        btn_row.pack(fill="x", padx=24)

        self.btn_start = tk.Button(
            btn_row, text="Start Live Stream", font=("Sans", 10, "bold"),
            bg="#10b981", fg="#030712", relief="flat", padx=14, pady=8, cursor="hand2",
            command=self.start_stream
        )
        self.btn_start.pack(side="left", expand=True, fill="x", padx=(0, 6))

        self.btn_stop = tk.Button(
            btn_row, text="Stop Stream", font=("Sans", 10, "bold"),
            bg="#334155", fg="#94a3b8", relief="flat", padx=14, pady=8, state="disabled",
            command=self.stop_stream
        )
        self.btn_stop.pack(side="left", expand=True, fill="x", padx=(6, 0))

        self.root.protocol("WM_DELETE_WINDOW", self.on_close)

    def start_stream(self):
        key = self.key_var.get().strip()
        if not key:
            messagebox.showwarning("Missing Stream Key", "Paste your YouTube Stream Key from YouTube Studio → Go Live first.")
            return

        display = os.environ.get("DISPLAY", ":0.0")
        x, y = 0, 0
        w, h = get_screen_size()

        if self.source_var.get() == "tv_window":
            geom = find_tradingview_geometry()
            if geom:
                wid, x, y, w, h, title = geom
                subprocess.run(["wmctrl", "-i", "-a", wid], check=False)
                time.sleep(0.25)
                self.status_lbl.configure(text=f"Capturing: {title[:36]}", fg="#22d3ee")
            else:
                messagebox.showinfo(
                    "TradingView Window Not Found",
                    f"No window with 'TradingView' or 'NIFTY' in its title was found. Capturing full screen ({w}x{h}) instead."
                )

        is_720 = self.quality_var.get().startswith("720p")
        out_w, out_h = (1280, 720) if is_720 else (1920, 1080)
        v_bitrate = "2500k" if is_720 else "3500k"
        buf_size = "5000k" if is_720 else "7000k"

        cmd = [
            "ffmpeg", "-y",
            "-f", "x11grab",
            "-framerate", "30",
            "-video_size", f"{w}x{h}",
            "-i", f"{display}+{x},{y}",
        ]

        if self.audio_var.get():
            cmd.extend(["-f", "pulse", "-i", "default"])
        else:
            # YouTube Live RTMP requires an audio stream even when streaming charts silently
            cmd.extend(["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"])

        vf_parts = [f"scale={out_w}:{out_h}:force_original_aspect_ratio=decrease,pad={out_w}:{out_h}:(ow-iw)/2:(oh-ih)/2:color=#03060f"]
        if self.watermark_var.get():
            vf_parts.append(
                "drawtext=text='SoloTick Labs  |  Telegram @SoloTickLabs':x=20:y=h-38:fontsize=16:fontcolor=white@0.85:box=1:boxcolor=black@0.45:boxborderw=8"
            )

        cmd.extend([
            "-vf", ",".join(vf_parts),
            "-c:v", "libx264", "-preset", "veryfast", "-tune", "zerolatency",
            "-pix_fmt", "yuv420p",
            "-b:v", v_bitrate, "-maxrate", v_bitrate, "-bufsize", buf_size,
            "-g", "60", "-keyint_min", "60",
            "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
            "-f", "flv", f"{YOUTUBE_RTMP_BASE}{key}",
        ])

        log_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "youtube_stream.log")
        self.log_f = open(log_path, "w")

        try:
            self.process = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=self.log_f, stderr=subprocess.STDOUT)
            self.start_ts = time.time()
            self.btn_start.configure(state="disabled", bg="#334155", fg="#94a3b8")
            self.btn_stop.configure(state="normal", bg="#ef4444", fg="#ffffff")
            self._tick_timer()
            threading.Thread(target=self._watch_proc, daemon=True).start()
        except Exception as exc:
            messagebox.showerror("FFmpeg Error", str(exc))

    def _tick_timer(self):
        if self.process and self.process.poll() is None:
            secs = int(time.time() - self.start_ts)
            h, rem = divmod(secs, 3600)
            m, s = divmod(rem, 60)
            self.status_lbl.configure(text=f"LIVE • {h:02d}:{m:02d}:{s:02d} streaming to YouTube", fg="#ef4444")
            self.root.after(1000, self._tick_timer)

    def _watch_proc(self):
        if self.process:
            rc = self.process.wait()
            if rc not in (0, -15, -2):
                self.root.after(0, lambda: self.status_lbl.configure(text=f"Stream stopped (code {rc}) — check youtube_stream.log", fg="#f59e0b"))
            self.root.after(0, self._reset_buttons)

    def _reset_buttons(self):
        self.btn_start.configure(state="normal", bg="#10b981", fg="#030712")
        self.btn_stop.configure(state="disabled", bg="#334155", fg="#94a3b8")

    def stop_stream(self):
        if self.process and self.process.poll() is None:
            try:
                self.process.send_signal(signal.SIGINT)
                self.process.wait(timeout=4)
            except Exception:
                self.process.kill()
        self.status_lbl.configure(text="Stream stopped cleanly", fg="#10b981")
        self._reset_buttons()

    def on_close(self):
        self.stop_stream()
        self.root.destroy()


if __name__ == "__main__":
    root = tk.Tk()
    YouTubeStreamerApp(root)
    root.mainloop()
