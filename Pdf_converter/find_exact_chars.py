import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the exact bytes/characters before </style>
pos = content.find('</style>')
if pos != -1:
    # Get the 10 characters before </style>
    start = max(0, pos - 20)
    segment = content[start:pos+8]  # Include </style>
    print("Segment before and including </style>: ")
    print(repr(segment))
    
    # Also check the line before and after
    lines = content.split('\n')
    for i, line in enumerate(lines):
        if '</style>' in line:
            print(f"Line {i+1}: {repr(line)}")
            # Show previous and next lines too
            if i > 0:
                print(f"Previous line: {repr(lines[i-1])}")
            if i < len(lines) - 1:
                print(f"Next line: {repr(lines[i+1])}")
            if i < len(lines) - 2:
                print(f"Next next line: {repr(lines[i+2])}")
            break
else:
    print("Could not find </style>")