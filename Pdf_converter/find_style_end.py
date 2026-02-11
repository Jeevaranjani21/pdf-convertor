import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find where the style content ends and the rest of JSX continues
style_end_pos = content.find('`}</style>', content.find('<style>{`'))
if style_end_pos != -1:
    # Look at the content after the style ends
    after_style = content[style_end_pos:style_end_pos+100]  # Look at 100 chars after style ends
    print("Content after style ends:")
    print(repr(after_style))
    
    # Also look for the combined toolbar section to see the full structure
    toolbar_pos = content.find('<div className="combined-toolbar">')
    if toolbar_pos != -1:
        print(f"\nToolbar found at position: {toolbar_pos}")
        # Look around the toolbar area
        toolbar_context = content[max(0, toolbar_pos-50):toolbar_pos+200]
        print("Context around toolbar:")
        print(repr(toolbar_context))