import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the problematic section
old_part = '  pointer-events: auto !important;\n}\n\n        \n`}</style>'
new_part = '  pointer-events: auto !important;\n}\n\n      `}</style>'

if old_part in content:
    print("Found the exact pattern to replace!")
    content_fixed = content.replace(old_part, new_part)
    
    # Write the fixed content back to the file
    with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
        f.write(content_fixed)
    
    print("Fixed the JSX issue!")
else:
    print("Pattern not found. Let me check the exact content again...")
    # Find where the issue might be
    pos = content.find('pointer-events: auto !important;')
    if pos != -1:
        context = content[pos:pos+100]
        print("Context after 'pointer-events: auto !important;':")
        print(repr(context))