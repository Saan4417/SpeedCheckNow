import os
from playwright.sync_api import sync_playwright, expect

def run(playwright):
    browser = playwright.chromium.launch()
    page = browser.new_page()

    # Get the absolute path to the index.html file
    file_path = os.path.abspath('index.html')
    page.goto(f'file://{file_path}')

    # Click the start button
    start_button = page.locator("#start-btn")
    start_button.click()

    # Wait for the download speed to update
    download_value_element = page.locator('.gauges .gauge:nth-child(1) .gauge-cover span')

    # Wait for the text content to not be '0.00'
    expect(download_value_element).not_to_have_text('0.00', timeout=30000)

    # Take a screenshot
    page.screenshot(path="jules-scratch/verification/verification.png")

    browser.close()

with sync_playwright() as playwright:
    run(playwright)
