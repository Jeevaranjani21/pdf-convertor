import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Get the exact lines around the problematic area
problematic_section = ''.join(lines[1354:1360])  # Lines 1355-1360 (0-indexed)
print("Problematic section:")
print(repr(problematic_section))
print("Formatted:")
print(problematic_section)