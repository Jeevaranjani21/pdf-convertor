import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the visual editor JSX structure and insert the style tag in the right place
# The style tag starts at line 668 with '      <style>{`' and ends around line 1356 with '      `}</style>'

# First, extract the style content
start_marker = '      <style>{`'
end_marker = '`}</style>'

start_pos = content.find(start_marker)
end_pos = content.find(end_marker, start_pos)

if start_pos != -1 and end_pos != -1:
    # Extract the entire style block
    style_start = start_pos
    style_end = end_pos + len(end_marker)
    style_block = content[style_start:style_end]
    
    # Remove the style block from its current position
    content_without_style = content[:start_pos] + content[style_end:]
    
    # Find where to insert the style block - it should go inside the visual editor JSX
    # Look for the visual editor container opening
    visual_editor_start = content_without_style.find('<div className="visual-editor-container">')
    if visual_editor_start != -1:
        # Find the first child element after the opening div to insert the style
        first_child_pos = content_without_style.find('>', visual_editor_start) + 1
        
        # Insert the style block right after the opening div
        fixed_content = content_without_style[:first_child_pos] + style_block + content_without_style[first_child_pos:]
        
        # Write the fixed content back to the file
        with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
            f.write(fixed_content)
        
        print("Fixed the JSX structure by moving the style tag inside the visual editor container!")
    else:
        print("Could not find visual editor container to insert style tag")
else:
    print("Could not find the style block")