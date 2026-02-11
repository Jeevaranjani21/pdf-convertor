import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the exact sequence around the problematic area
pos = content.find('z-index: 100000 !important;')
if pos != -1:
    # Get a larger context
    start = max(0, pos - 100)
    end = min(len(content), pos + 200)
    context = content[start:end]
    print("Context around the issue:")
    print(repr(context))
    print("\nFormatted:")
    print(context)