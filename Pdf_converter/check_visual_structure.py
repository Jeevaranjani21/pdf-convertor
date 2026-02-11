import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the visual editor section to see current structure
visual_start = content.find('<div className="visual-editor-container">')
if visual_start != -1:
    # Find the next few closing tags after the visual editor starts
    # Look for the structure after the visual editor
    search_area = content[visual_start:visual_start+2000]  # Look at 2000 chars after visual editor start
    print("Structure after visual editor starts:")
    lines = search_area.split('\n')
    for i, line in enumerate(lines[:30]):  # Print first 30 lines of the search area
        print(f'{i:2d}: {repr(line)}')