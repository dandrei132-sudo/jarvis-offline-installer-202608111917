from playwright.sync_api import sync_playwright
import time
out_file = r"C:\Users\dandr\.copilot\chats\78e81c3c-1ba5-4a2a-aa82-a1cdb9752058\installer\app\data\chatgpt_edge_response.txt"
user_data_dir = r"C:\Users\dandr\AppData\Local\Microsoft\Edge\User Data"

with sync_playwright() as p:
    browser = p.chromium.launch_persistent_context(user_data_dir=user_data_dir, channel="msedge", headless=False)
    page = browser.new_page()
    page.goto("https://chat.openai.com/", timeout=120000)
    # Wait for input area
    try:
        page.wait_for_selector('textarea', timeout=60000)
        textarea = page.locator('textarea').first
        textarea.click()
        textarea.fill('JARVIS connection test - please reply with the single word CONNECTED')
        textarea.press('Enter')
    except Exception:
        # fallback to contenteditable
        page.evaluate("() => { let e = document.querySelector('[contenteditable]'); if(e){ e.focus(); } }")
        page.keyboard.type('JARVIS connection test - please reply with the single word CONNECTED')
        page.keyboard.press('Enter')

    # wait for assistant reply
    time.sleep(2)
    # wait up to 2 minutes for a new assistant message
    found = None
    for i in range(60):
        try:
            # chat messages have role=assistant in the DOM; find last assistant bubble markdown
            elems = page.query_selector_all('div.markdown, div.text-contents')
            if elems:
                last = elems[-1].inner_text()
                if 'CONNECTED' in last.upper() or len(last.strip())>0:
                    found = last
                    break
        except Exception:
            pass
        time.sleep(2)
    if not found:
        found = 'NO_REPLY_OR_TIMEOUT'
    # ensure data folder exists
    import os
    os.makedirs(os.path.dirname(out_file), exist_ok=True)
    with open(out_file, 'w', encoding='utf-8') as f:
        f.write(found)
    print('Saved assistant reply to', out_file)
    browser.close()
