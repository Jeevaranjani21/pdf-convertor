import sys

# Set the encoding to utf-8 for stdout
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the complete template literal by looking for the pattern
import re
# Look for template literals that contain style tags
pattern = r'`([\s\S]*?</style>[\s\S]*?)`'
matches = re.findall(pattern, content)

if matches:
    print("Found template literal containing </style>:")
    for i, match in enumerate(matches):
        print(f"Match {i+1}:")
        print(repr(match[:200] + "..." if len(match) > 200 else match))
        print()
else:
    print("No template literal with </style> found")

# Also look for the specific line around 1357
lines = content.split('\n')
for i, line in enumerate(lines[max(0, 1350-1):min(len(lines), 1365)], start=max(0, 1350)):
    print(f"{i+1:4d}: {repr(line)}")