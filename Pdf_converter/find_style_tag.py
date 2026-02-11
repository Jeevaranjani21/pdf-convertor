import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the exact pattern around the </style> tag
pos = content.find('</style>')
if pos != -1:
    # Get context around </style>
    start = max(0, pos - 20)
    end = min(len(content), pos + 20)
    context = content[start:end]
    print("Context around </style>:")
    print(repr(context))
    print("\nLarger context around </style>:")
    start_large = max(0, pos - 100)
    end_large = min(len(content), pos + 50)
    context_large = content[start_large:end_large]
    print(repr(context_large))
else:
    print("Could not find </style>")