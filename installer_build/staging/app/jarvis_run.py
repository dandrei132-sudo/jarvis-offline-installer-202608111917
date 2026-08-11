import tkinter as tk
import webbrowser
import os
from tkinter import messagebox

APP_TITLE = "JARVIS - Viral Shorts Builder"

def open_chatgpt():
    try:
        webbrowser.open('microsoft-edge:https://chat.openai.com/')
    except Exception:
        webbrowser.open('https://chat.openai.com/')

def show_about():
    messagebox.showinfo(APP_TITLE, "JARVIS launcher installed. Use 'Connect to ChatGPT' to authenticate and start the assistant.\n\nThis is a local lightweight launcher.")

root = tk.Tk()
root.title(APP_TITLE)
root.geometry('420x200')

frame = tk.Frame(root, padx=16, pady=16)
frame.pack(fill='both', expand=True)

lbl = tk.Label(frame, text='JARVIS: Viral Shorts Autopilot', font=('Segoe UI', 14, 'bold'))
lbl.pack(pady=(0,10))

btn_connect = tk.Button(frame, text='Connect to ChatGPT (Edge)', width=28, command=open_chatgpt)
btn_connect.pack(pady=6)

btn_about = tk.Button(frame, text='About / Info', width=28, command=show_about)
btn_about.pack(pady=6)

btn_quit = tk.Button(frame, text='Quit', width=28, command=root.quit)
btn_quit.pack(pady=6)

# Center window on screen
root.update_idletasks()
width = root.winfo_width()
height = root.winfo_height()
x = (root.winfo_screenwidth() // 2) - (width // 2)
y = (root.winfo_screenheight() // 2) - (height // 2)
root.geometry(f'{width}x{height}+{x}+{y}')

root.mainloop()