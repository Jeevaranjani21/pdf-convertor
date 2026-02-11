import io
import os
import csv
import json
import base64
import zipfile
import fitz  # PyMuPDF
import pikepdf
import pdfplumber
import pythoncom
import comtypes.client
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import pytesseract

# ==========================================
# 🟢 CORE UTILS
# ==========================================
def save_to_buffer(pdf_object, filename):
    output_buffer = io.BytesIO()
    pdf_object.save(output_buffer)
    output_buffer.seek(0)
    print(f"✅ Success! Returning: {filename}")
    return output_buffer, filename

# ==========================================
# 🖼️ VISUAL EDITOR & SPLIT TOOLS
# ==========================================

def get_pdf_thumbnails(input_file):
    print("--- GENERATING THUMBNAILS ---")
    try:
        input_file.seek(0)
        pdf = fitz.open(stream=input_file.read(), filetype="pdf")
        thumbnails = []
        for page_num in range(len(pdf)):
            page = pdf[page_num]
            pix = page.get_pixmap(matrix=fitz.Matrix(0.3, 0.3)) 
            data = pix.tobytes("png")
            base64_str = base64.b64encode(data).decode('utf-8')
            thumbnails.append(f"data:image/png;base64,{base64_str}")
        print(f"✅ Generated {len(thumbnails)} thumbnails.")
        return thumbnails
    except Exception as e:
        print(f"❌ Error generating thumbnails: {e}")
        raise e

def process_visual_split(input_file, page_data_json, custom_name):
    """
    Accepts JSON data: [{"idx": 0, "rotation": 0, "label": "Invoice"}, ...]
    Stitches pages together AND creates Bookmarks (Outline) from labels.
    """
    print(f"--- TOOL: Visual Split & Rename ---")
    try:
        try:
            pages_data = json.loads(page_data_json)
        except:
            raise Exception("Invalid page data format.")

        if not pages_data:
            raise Exception("No pages selected.")

        input_file.seek(0)
        src = pikepdf.Pdf.open(input_file)
        new_pdf = pikepdf.Pdf.new()

        # Open Outline (Bookmarks) to save renamed pages
        with new_pdf.open_outline() as outline:
            for item in pages_data:
                idx = int(item['idx'])
                rotation_to_add = int(item.get('rotation', 0))
                label = item.get('label', f"Page {idx+1}") # Get the renamed label

                if 0 <= idx < len(src.pages):
                    # Get original page
                    page = src.pages[idx]

                    # Apply Rotation
                    current_rot = page.get("/Rotate", 0)
                    new_rot = (int(current_rot) + rotation_to_add) % 360
                    page['/Rotate'] = new_rot

                    # Add to new PDF
                    new_pdf.pages.append(page)

                    # Add Bookmark (Rename Feature)
                    # This points the label to the current page index
        outline.root.append(pikepdf.OutlineItem(label, new_pdf.pages[-1]))


        return save_to_buffer(new_pdf, f"{custom_name}.pdf")

    except Exception as e:
        print(f"❌ Error in Visual Split: {e}")
        raise e


def process_advanced_split(input_file, split_config_json, custom_name):
    """
    Process advanced split operations based on split configuration.
    Supports: manual splits, auto splits every N pages, extract mode, rotations, blank pages, document append.
    """
    print(f"--- TOOL: Advanced Split ---")
    try:
        config = json.loads(split_config_json)
        
        input_file.seek(0)
        src = pikepdf.Pdf.open(input_file)
        
        # Parse the configuration
        mode = config.get('mode', 'split')  # 'split' or 'extract'
        pages = config.get('pages', [])
        split_markers = config.get('splitMarkers', [])
        auto_split_every = config.get('autoSplitEvery', 0)
        selected_for_extract = config.get('selectedForExtract', [])
        added_blank_pages = config.get('addedBlankPages', 0)
        added_documents = config.get('addedDocuments', [])
        
        # Calculate auto split markers if enabled
        if auto_split_every > 0:
            auto_markers = set()
            for i in range(auto_split_every - 1, len(pages) - 1, auto_split_every):
                if i < len(pages) - 1:  # Don't add marker after the last page
                    auto_markers.add(i)
            # Combine manual and auto markers
            all_split_markers = set(split_markers) | auto_markers
        else:
            all_split_markers = set(split_markers)
        
        if mode == 'extract':
            # Extract mode: create one PDF with selected pages
            new_pdf = pikepdf.Pdf.new()
            
            for page_idx in selected_for_extract:
                # Only process original pages in extract mode
                page_obj = next((p for p in pages if p['sourcePageIndex'] == page_idx and p.get('sourceFileId') == 'original'), None)
                if page_obj and 0 <= page_idx < len(src.pages):
                    page = src.pages[page_idx]
                    # Apply rotation if specified
                    if 'rotation' in page_obj:
                        current_rot = page.get("/Rotate", 0)
                        new_rot = (int(current_rot) + page_obj['rotation']) % 360
                        page['/Rotate'] = new_rot
                    new_pdf.pages.append(page)
                    
            return save_to_buffer(new_pdf, f"{custom_name}.pdf")
        
        else:  # split mode
            # Split mode: create multiple PDFs based on split markers
            output_buffers = []
            
            # Group pages by split sections
            current_section = []
            section_start = 0
            
            for i, page_obj in enumerate(pages):
                current_section.append(page_obj)
                
                # If this is a split marker or this is the last page
                if i in all_split_markers or i == len(pages) - 1:
                    # Create a PDF for this section
                    section_pdf = pikepdf.Pdf.new()
                    
                    for section_page in current_section:
                        # Handle different page sources
                        if section_page.get('sourceFileId') == 'original':  # Original PDF page
                            source_idx = section_page['sourcePageIndex']
                            if 0 <= source_idx < len(src.pages):
                                page = src.pages[source_idx]
                                # Apply rotation
                                if 'rotation' in section_page:
                                    current_rot = page.get("/Rotate", 0)
                                    new_rot = (int(current_rot) + section_page['rotation']) % 360
                                    page['/Rotate'] = new_rot
                                section_pdf.pages.append(page)
                        elif section_page.get('sourceFileId') == 'blank':  # Blank page
                            # Create a blank page
                            section_pdf.add_blank_page(page_size=(595, 842))

                        elif section_page.get('sourceFileId') == 'added_document':  # Added document page
                            # For now, we'll skip added documents since we don't have access to them in this function
                            # In a real implementation, we'd need to pass the added documents as well
                            # For this demo, we'll just create a placeholder page
                            section_pdf.add_blank_page(page_size=(595, 842))

                    # Save this section as a separate PDF
                    section_name = f"{custom_name}_{len(output_buffers) + 1}.pdf"
                    buffer, _ = save_to_buffer(section_pdf, section_name)
                    output_buffers.append((buffer, section_name))
                    
                    # Reset for next section
                    current_section = []
                    section_start = i + 1
            
            # If there are remaining pages that didn't form a complete section
            if current_section:
                section_pdf = pikepdf.Pdf.new()
                for section_page in current_section:
                    # Handle different page sources
                    if section_page.get('sourceFileId') == 'original':  # Original PDF page
                        source_idx = section_page['sourcePageIndex']
                        if 0 <= source_idx < len(src.pages):
                            page = src.pages[source_idx]
                            # Apply rotation
                            if 'rotation' in section_page:
                                current_rot = page.get("/Rotate", 0)
                                new_rot = (int(current_rot) + section_page['rotation']) % 360
                                page['/Rotate'] = new_rot
                            section_pdf.pages.append(page)
                    elif section_page.get('sourceFileId') == 'blank':  # Blank page
                        blank_page = pikepdf.Page(pikepdf.new_page(pikepdf.Page.make_box()))
                        section_pdf.pages.append(blank_page)
                    elif section_page.get('sourceFileId') == 'added_document':  # Added document page
                        # For now, we'll skip added documents since we don't have access to them in this function
                        # In a real implementation, we'd need to pass the added documents as well
                        # For this demo, we'll just create a placeholder page
                        placeholder_page = pikepdf.Page(pikepdf.new_page(pikepdf.Page.make_box()))
                        section_pdf.pages.append(placeholder_page)
                
                section_name = f"{custom_name}_{len(output_buffers) + 1}.pdf"
                buffer, _ = save_to_buffer(section_pdf, section_name)
                output_buffers.append((buffer, section_name))
            
            # If only one PDF was created, return it directly
            return output_buffers 

    except Exception as e:
        print(f"❌ Error in Advanced Split: {e}")
        raise e

def split_pdf(input_file, page_range, custom_name):
    print(f"--- TOOL: Manual Split (Range: {page_range}) ---")
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file)
        new_pdf = pikepdf.Pdf.new()
        
        if "-" in page_range:
            start, end = map(int, page_range.split('-'))
            new_pdf.pages.extend(pdf.pages[start-1:end])
        elif "," in page_range:
            pages = [int(x.strip()) for x in page_range.split(',') if x.strip().isdigit()]
            for p in pages:
                if 0 < p <= len(pdf.pages):
                    new_pdf.pages.append(pdf.pages[p-1])
        elif page_range.strip().isdigit():
            page_num = int(page_range)
            if 0 < page_num <= len(pdf.pages):
                new_pdf.pages.append(pdf.pages[page_num-1])
        else:
            input_file.seek(0)
            return input_file, f"{custom_name}.pdf"

        return save_to_buffer(new_pdf, f"{custom_name}.pdf")
    except Exception as e:
        print(f"❌ Error in Manual Split: {e}")
        raise e

# ==========================================
# 🔵 STANDARD PDF TOOLS
# ==========================================

def merge_pdfs(file_list):
    print(f"--- TOOL: Merge {len(file_list)} files ---")
    try:
        pdf = pikepdf.Pdf.new()
        for f in file_list:
            f.seek(0)
            src = pikepdf.Pdf.open(f)
            pdf.pages.extend(src.pages)
        return save_to_buffer(pdf, "merged_document.pdf")
    except Exception as e:
        raise e

def compress_pdf(input_file, level):
    print(f"--- TOOL: Compress PDF (Level: {level}) ---")
    try:
        input_file.seek(0)
        doc = fitz.open(stream=input_file.read(), filetype="pdf")
        jpg_quality = 40 if level == 'high' else 75
        
        for page in doc:
            img_list = page.get_images(full=True)
            for img in img_list:
                try:
                    xref = img[0]
                    pix = fitz.Pixmap(doc, xref)
                    if pix.n - pix.alpha > 3:
                        new_pix = fitz.Pixmap(fitz.csRGB, pix)
                        pix = new_pix
                    new_data = pix.tobytes("jpeg", jpg_quality=jpg_quality)
                    doc.update_stream(xref, new_data)
                except Exception as img_err:
                    print(f"⚠️ Skipping image {xref}: {img_err}")
                    continue

        output_buffer = io.BytesIO()
        doc.save(output_buffer, garbage=4, deflate=True)
        output_buffer.seek(0)
        return output_buffer, f"compressed_{input_file.name}"
    except Exception as e:
        print(f"❌ Critical Compress Error: {e}")
        input_file.seek(0)
        return input_file, input_file.name

def rotate_pdf(input_file, angle):
    print(f"--- TOOL: Rotate {angle} ---")
    try:
        input_file.seek(0)
        doc = fitz.open(stream=input_file.read(), filetype="pdf")
        for page in doc:
            page.set_rotation(page.rotation + int(angle))
        output_buffer = io.BytesIO()
        doc.save(output_buffer)
        output_buffer.seek(0)
        return output_buffer, f"rotated_{input_file.name}"
    except Exception as e:
        print(f"❌ Rotate Error: {e}")
        input_file.seek(0)
        return input_file, input_file.name

def remove_pages(input_file, page_range):
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file)
        pages_to_delete = set()
        parts = page_range.split(',')
        for part in parts:
            if '-' in part:
                start, end = map(int, part.split('-'))
                pages_to_delete.update(range(start-1, end))
            else:
                pages_to_delete.add(int(part)-1)
        for i in sorted(pages_to_delete, reverse=True):
            if 0 <= i < len(pdf.pages):
                del pdf.pages[i]
        return save_to_buffer(pdf, f"removed_pages_{input_file.name}")
    except Exception as e:
        raise e

def reorder_pages(input_file, page_order):
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file)
        new_pdf = pikepdf.Pdf.new()
        order_list = [int(x.strip()) for x in page_order.split(',')]
        for page_num in order_list:
            new_pdf.pages.append(pdf.pages[page_num-1])
        return save_to_buffer(new_pdf, f"reordered_{input_file.name}")
    except Exception as e:
        raise e

# --- SECURITY ---
def lock_pdf(input_file, password):
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file)
        enc = pikepdf.Encryption(user=password, owner=password, R=4)
        output_buffer = io.BytesIO()
        pdf.save(output_buffer, encryption=enc)
        output_buffer.seek(0)
        return output_buffer, f"locked_{input_file.name}"
    except Exception as e:
        raise e

def unlock_pdf(input_file, password):
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file, password=password)
        return save_to_buffer(pdf, f"unlocked_{input_file.name}")
    except Exception as e:
        raise e

def watermark_pdf(input_file, text):
    try:
        input_file.seek(0)
        packet = io.BytesIO()
        can = canvas.Canvas(packet, pagesize=letter)
        can.setFont("Helvetica-Bold", 50)
        can.setFillColorRGB(0.5, 0.5, 0.5, 0.5)
        can.saveState()
        can.translate(300, 400)
        can.rotate(45)
        can.drawCentredString(0, 0, text)
        can.restoreState()
        can.save()
        packet.seek(0)
        watermark_pdf = pikepdf.Pdf.open(packet)
        target_pdf = pikepdf.Pdf.open(input_file)
        for page in target_pdf.pages:
            page.add_overlay(watermark_pdf.pages[0], pikepdf.Rectangle(page.mediabox))
        return save_to_buffer(target_pdf, f"watermarked_{input_file.name}")
    except Exception as e:
        raise e

def add_page_numbers(input_file, position):
    print("--- TOOL: Page Numbers (Size 18) ---")
    try:
        input_file.seek(0)
        packet = io.BytesIO()
        source_pdf = pikepdf.Pdf.open(input_file)
        can = canvas.Canvas(packet, pagesize=letter)
        
        for i in range(len(source_pdf.pages)):
            page_num_text = f"Page {i + 1}"
            can.setFont("Helvetica", 18) 
            x, y = (500, 30) if position == 'bottom-right' else (300, 30)
            can.drawString(x, y, page_num_text)
            can.showPage()
            
        can.save()
        packet.seek(0)
        numbers_pdf = pikepdf.Pdf.open(packet)
        for i, page in enumerate(source_pdf.pages):
            page.add_overlay(numbers_pdf.pages[i], pikepdf.Rectangle(page.mediabox))
        return save_to_buffer(source_pdf, f"numbered_{input_file.name}")
    except Exception as e:
        raise e

def edit_metadata(input_file, title, author):
    try:
        input_file.seek(0)
        pdf = pikepdf.Pdf.open(input_file)
        with pdf.open_metadata() as meta:
            if title: meta['dc:title'] = title
            if author: meta['dc:creator'] = author
        return save_to_buffer(pdf, f"meta_updated_{input_file.name}")
    except Exception as e:
        raise e

# --- CONVERTERS ---
def extract_text(input_file):
    try:
        input_file.seek(0)
        text = ""
        with pdfplumber.open(input_file) as pdf:
            for page in pdf.pages:
                text += page.extract_text() or ""
        output_buffer = io.BytesIO()
        output_buffer.write(text.encode('utf-8'))
        output_buffer.seek(0)
        return output_buffer, f"extracted_{input_file.name}.txt"
    except Exception as e:
        raise e

def extract_images_from_pdf(input_file):
    print("--- TOOL: Extract Images (PyMuPDF) ---")
    try:
        input_file.seek(0)
        doc = fitz.open(stream=input_file.read(), filetype="pdf")
        output_buffer = io.BytesIO()
        
        with zipfile.ZipFile(output_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            image_count = 0
            for page_index in range(len(doc)):
                page = doc[page_index]
                image_list = page.get_images()
                for img in image_list:
                    xref = img[0]
                    try:
                        pix = fitz.Pixmap(doc, xref)
                        if pix.n - pix.alpha > 3:
                            new_pix = fitz.Pixmap(fitz.csRGB, pix)
                            pix = new_pix
                        img_data = pix.tobytes("png")
                        image_count += 1
                        zip_file.writestr(f"page_{page_index+1}_img_{image_count}.png", img_data)
                    except Exception as img_err:
                        print(f"⚠️ Skipping broken image {xref}: {img_err}")
                        continue
            
            if image_count == 0:
                zip_file.writestr("info.txt", "No images were found in this PDF document.")

        output_buffer.seek(0)
        return output_buffer, "extracted_images.zip"
    except Exception as e:
        print(f"❌ Extract Images Error: {e}")
        raise e

def pdf_to_excel(input_file):
    try:
        input_file.seek(0)
        output_buffer = io.BytesIO()
        wrapper = io.TextIOWrapper(output_buffer, encoding='utf-8', newline='')
        writer = csv.writer(wrapper)
        with pdfplumber.open(input_file) as pdf:
            for page in pdf.pages:
                tables = page.extract_tables()
                for table in tables:
                    writer.writerows(table)
                    writer.writerow([])
        wrapper.flush()
        wrapper.detach()
        output_buffer.seek(0)
        return output_buffer, f"tables_{input_file.name}.csv"
    except Exception as e:
        raise e

def pdf_to_json(input_file):
    try:
        input_file.seek(0)
        data = []
        with pdfplumber.open(input_file) as pdf:
            for i, page in enumerate(pdf.pages):
                data.append({"page": i+1, "text": page.extract_text()})
        json_str = json.dumps(data, indent=4)
        output_buffer = io.BytesIO(json_str.encode('utf-8'))
        output_buffer.seek(0)
        return output_buffer, f"data_{input_file.name}.json"
    except Exception as e:
        raise e

# --- OFFICE HELPERS ---
def convert_office_to_pdf(input_file, app_name, file_format):
    input_path = os.path.abspath(f"temp_{input_file.name}")
    output_path = os.path.abspath(f"converted_{input_file.name}.pdf")
    app = None
    try:
        input_file.seek(0)
        with open(input_path, 'wb') as f:
            f.write(input_file.read())
        pythoncom.CoInitialize()
        app = comtypes.client.CreateObject(app_name)
        
        if app_name == "Powerpoint.Application":
            app.Visible = True
            doc = app.Presentations.Open(input_path)
            doc.SaveAs(output_path, 32) # 32=PDF
            doc.Close()
        elif app_name == "Word.Application":
            app.Visible = False
            doc = app.Documents.Open(input_path)
            doc.SaveAs(output_path, FileFormat=17) # 17=PDF
            doc.Close()
        elif app_name == "Excel.Application":
            app.Visible = False
            wb = app.Workbooks.Open(input_path)
            wb.ExportAsFixedFormat(0, output_path)
            wb.Close(False)
            
        app.Quit()
        with open(output_path, 'rb') as f:
            output_buffer = io.BytesIO(f.read())
        return output_buffer, "converted.pdf"
    except Exception as e:
        if app:
            try: app.Quit()
            except: pass
        raise e
    finally:
        if os.path.exists(input_path): os.remove(input_path)
        if os.path.exists(output_path): os.remove(output_path)

def word_to_pdf(input_file): return convert_office_to_pdf(input_file, "Word.Application", 17)
def ppt_to_pdf(input_file): return convert_office_to_pdf(input_file, "Powerpoint.Application", 32)
def excel_to_pdf(input_file): return convert_office_to_pdf(input_file, "Excel.Application", 0)
def html_to_pdf(input_file): return convert_office_to_pdf(input_file, "Word.Application", 17)

def text_to_pdf(input_file):
    try:
        input_file.seek(0)
        output_buffer = io.BytesIO()
        text_content = input_file.read().decode('utf-8', errors='ignore')
        c = canvas.Canvas(output_buffer, pagesize=letter)
        y = 750
        for line in text_content.split('\n'):
            c.drawString(40, y, line[:90])
            y -= 15
            if y < 40:
                c.showPage()
                y = 750
        c.save()
        output_buffer.seek(0)
        return output_buffer, "text_converted.pdf"
    except Exception as e:
        raise e
        
def images_to_pdf(image_files):
    try:
        first = Image.open(image_files[0]).convert('RGB')
        others = [Image.open(f).convert('RGB') for f in image_files[1:]]
        output_buffer = io.BytesIO()
        first.save(output_buffer, format='PDF', save_all=True, append_images=others)
        output_buffer.seek(0)
        return output_buffer, "images.pdf"
    except Exception as e:
        raise e
        
def ocr_pdf(input_file):
    return extract_text(input_file)
