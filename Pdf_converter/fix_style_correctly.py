import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the visual editor section to see where the style tag should go
start_pos = content.find('<div className="visual-editor-container">')
if start_pos != -1:
    # Look for the end of the visual editor section
    # Find the corresponding closing tags
    print("Visual editor section found. Looking for its structure...")
    
    # Find the combined toolbar section
    toolbar_start = content.find('<div className="combined-toolbar">', start_pos)
    editor_body_start = content.find('<div className="editor-body">', start_pos)
    
    print(f"Toolbar starts at: {toolbar_start}")
    print(f"Editor body starts at: {editor_body_start}")
    
    # The style tag should probably go right after the toolbar and before the editor body
    if toolbar_start != -1 and editor_body_start != -1:
        # Insert the style tag between toolbar and editor body
        insert_pos = content.rfind(')', toolbar_start, editor_body_start) + 1  # After the toolbar JSX closes
        if insert_pos > 0:
            # Extract the style tag from its current incorrect position
            style_pattern_start = content.find('      <style>{`')
            style_pattern_end = content.find('`}</style>', style_pattern_start)
            
            if style_pattern_start != -1 and style_pattern_end != -1:
                style_content = content[style_pattern_start:style_pattern_end + len('`}</style>')]
                # Remove the style content from its current position
                content_before = content[:style_pattern_start]
                content_after = content[style_pattern_end + len('`}</style>'):]
                content_without_style = content_before + content_after
                
                # Insert the style content in the correct position
                fixed_content = content_without_style[:insert_pos] + style_content + content_without_style[insert_pos:]
                
                # Write the fixed content back
                with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
                    f.write(fixed_content)
                
                print("Fixed the style tag placement correctly!")
            else:
                print("Could not find the style tag content")
        else:
            print("Could not find insertion position")
    else:
        print("Could not find toolbar or editor body")
else:
    print("Could not find visual editor container")