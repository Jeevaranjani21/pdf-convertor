import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the problematic section
start_pos = content.find('/* ensure finish button is above everything */')
if start_pos != -1:
    # Extract a section around that position
    start_idx = max(0, start_pos - 50)
    end_idx = min(len(content), start_pos + 300)
    section = content[start_idx:end_idx]
    print("Section around the problematic area:")
    print(repr(section))
    print("\nFormatted view:")
    print(section)
else:
    print("Could not find the target text")