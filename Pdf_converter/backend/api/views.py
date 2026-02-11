from rest_framework.decorators import api_view
from django.http import JsonResponse, HttpResponse, FileResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import authenticate
from . import services
import json
import os
import zipfile
import fitz 
from io import BytesIO
from django.http import HttpResponse, Http404
from docx import Document
from pypdf import PdfReader
import os, uuid, zipfile
from django.conf import settings

@api_view(["GET"])
def download_zip(request, job_id):
    """
    Creates a zip containing all PDFs for the given job_id from temp folder.
    Assumes your prepare_result stored PDFs as: {tempdir}/{job_id}_{filename}
    """
    temp_dir = tempfile.gettempdir()

    # find all files that belong to this job
    job_files = []
    for fname in os.listdir(temp_dir):
        if fname.startswith(f"{job_id}_") and fname.lower().endswith(".pdf"):
            job_files.append(os.path.join(temp_dir, fname))

    if not job_files:
        raise Http404("No PDFs found for this job")

    zip_path = os.path.join(temp_dir, f"{job_id}_all_pdfs.zip")

    # create zip
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for abs_path in job_files:
            # remove job_id_ prefix inside the zip
            base = os.path.basename(abs_path)
            arcname = base.replace(f"{job_id}_", "", 1)
            zf.write(abs_path, arcname=arcname)

    return FileResponse(
        open(zip_path, "rb"),
        as_attachment=True,
        filename=f"{job_id}_results.zip"
    )
RESULTS_DIR = os.path.join(os.getcwd(), "results") 
def _job_folder(job_id: str):
    # Example path: results/<job_id>/
    folder = os.path.join(RESULTS_DIR, job_id)
    if not os.path.isdir(folder):
        raise Http404("Job not found")
    return folder

def export_text(request, job_id):
    folder = _job_folder(job_id)

    # zip all txt (one per pdf)
    mem = BytesIO()
    with zipfile.ZipFile(mem, "w", zipfile.ZIP_DEFLATED) as z:
        for fn in sorted(os.listdir(folder)):
            if fn.lower().endswith(".pdf"):
                pdf_path = os.path.join(folder, fn)
                reader = PdfReader(pdf_path)
                text = []
                for page in reader.pages:
                    text.append(page.extract_text() or "")
                txt_name = fn.rsplit(".", 1)[0] + ".txt"
                z.writestr(txt_name, "\n\n".join(text))
    mem.seek(0)

    resp = HttpResponse(mem.getvalue(), content_type="application/zip")
    resp["Content-Disposition"] = f'attachment; filename="{job_id}_text.zip"'
    return resp

def export_word(request, job_id):
    folder = _job_folder(job_id)

    doc = Document()
    doc.add_heading("Exported from PDF Pro", level=1)

    for fn in sorted(os.listdir(folder)):
        if fn.lower().endswith(".pdf"):
            doc.add_heading(fn, level=2)
            pdf_path = os.path.join(folder, fn)
            reader = PdfReader(pdf_path)
            for page in reader.pages:
                t = page.extract_text() or ""
                if t.strip():
                    doc.add_paragraph(t)

    mem = BytesIO()
    doc.save(mem)
    mem.seek(0)

    resp = HttpResponse(
        mem.getvalue(),
        content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )
    resp["Content-Disposition"] = f'attachment; filename="{job_id}.docx"'
    return resp

@csrf_exempt
@api_view(['POST'])
def login_user(request):
    try:
        data = request.data
        user = authenticate(username=data.get('username'), password=data.get('password'))
        if user:
            return JsonResponse({'status': 'success', 'role': 'admin' if user.is_superuser else 'user', 'username': user.username})
        return JsonResponse({'status': 'error', 'message': 'Invalid credentials'}, status=401)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
def get_job_dir(job_id: str) -> str:
    job_dir = os.path.join(settings.MEDIA_ROOT, "jobs", job_id)
    os.makedirs(job_dir, exist_ok=True)
    return job_dir

def list_job_pdfs(job_id: str):
    job_dir = get_job_dir(job_id)
    files = [f for f in os.listdir(job_dir) if f.lower().endswith(".pdf")]
    files.sort()
    return job_dir, files

@api_view(['GET'])
def get_history(request):
    return JsonResponse([
        {"file": "sample.pdf", "tool": "Split", "date": "2025-01-02"}
    ], safe=False)

@api_view(['POST'])
def get_preview(request):
    print("--- GENERATING PREVIEW ---")
    try:
        if 'files' not in request.FILES:
             return JsonResponse({'error': 'No file uploaded'}, status=400)
        thumbnails = services.get_pdf_thumbnails(request.FILES['files'])
        return JsonResponse({'images': thumbnails})
    except Exception as e:
        print(f"Preview Failed: {e}")
        return JsonResponse({'error': str(e)}, status=500)

@api_view(["POST"])
def prepare_result(request):
    print("--- PREPARING RESULT ---")
    try:
        if "files" not in request.FILES:
            return JsonResponse({"error": "No file uploaded"}, status=400)

        file = request.FILES["files"]
        page_data = request.POST.get("page_data")
        custom_name = request.POST.get("custom_name", "document")

        if not page_data:
            return JsonResponse({"error": "No page data"}, status=400)

        import uuid
        job_id = str(uuid.uuid4())
        job_dir = get_job_dir(job_id)

        result = services.process_advanced_split(file, page_data, custom_name)

        results = []

        # ✅ SPLIT MODE → list of PDFs
        if isinstance(result, list):
            for buffer, filename in result:
                safe_name = os.path.basename(filename)
                abs_path = os.path.join(job_dir, safe_name)

                buffer.seek(0)
                with open(abs_path, "wb") as out:
                    out.write(buffer.read())

                results.append({
                    "name": safe_name,
                    "size": os.path.getsize(abs_path),
                    "url": f"/download_result/{job_id}/{safe_name}",
                })

        # ✅ EXTRACT MODE → single PDF
        else:
            buffer, filename = result
            safe_name = os.path.basename(filename)
            abs_path = os.path.join(job_dir, safe_name)

            buffer.seek(0)
            with open(abs_path, "wb") as out:
                out.write(buffer.read())

            results.append({
                "name": safe_name,
                "size": os.path.getsize(abs_path),
                "url": f"/download_result/{job_id}/{safe_name}",
            })

        return JsonResponse({
            "jobId": job_id,
            "results": results,
            "zipUrl": f"/download_zip/{job_id}/",   # ✅ IMPORTANT (front-end expects this)
        })

    except Exception as e:
        print("❌ PREPARE ERROR:", e)
        return JsonResponse({"error": str(e)}, status=500)

@api_view(["GET"])
def download_result(request, job_id, filename):
    job_dir = get_job_dir(job_id)
    abs_path = os.path.join(job_dir, os.path.basename(filename))

    if not os.path.exists(abs_path):
        raise Http404("File not found")

    return FileResponse(open(abs_path, "rb"), as_attachment=True, filename=os.path.basename(filename))


@api_view(["GET"])
def download_zip(request, job_id):
    job_dir, pdfs = list_job_pdfs(job_id)
    if not pdfs:
        return JsonResponse({"error": "No PDFs found for this job"}, status=404)

    zip_path = os.path.join(job_dir, f"{job_id}.zip")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in pdfs:
            abs_pdf = os.path.join(job_dir, fn)
            zf.write(abs_pdf, arcname=fn)

    return FileResponse(open(zip_path, "rb"), as_attachment=True, filename=f"{job_id}.zip")
@api_view(["GET"])
def export_text(request, job_id):
    job_dir, pdfs = list_job_pdfs(job_id)
    if not pdfs:
        return JsonResponse({"error": "No PDFs found for this job"}, status=404)

    import fitz  # pymupdf
    out_path = os.path.join(job_dir, "export.txt")

    with open(out_path, "w", encoding="utf-8") as out:
        for fn in pdfs:
            out.write(f"\n\n===== {fn} =====\n\n")
            doc = fitz.open(os.path.join(job_dir, fn))
            for p in doc:
                out.write(p.get_text("text") or "")
                out.write("\n")
            doc.close()

    return FileResponse(open(out_path, "rb"), as_attachment=True, filename="export.txt")
@api_view(["GET"])
def export_word(request, job_id):
    job_dir, pdfs = list_job_pdfs(job_id)
    if not pdfs:
        return JsonResponse({"error": "No PDFs found for this job"}, status=404)

    doc = Document()

    for fn in pdfs:
        doc.add_heading(fn, level=2)

        pdf_path = os.path.join(job_dir, fn)
        pdf = fitz.open(pdf_path)

        for page in pdf:
            text = (page.get_text("text") or "").strip()
            if text:
                doc.add_paragraph(text)

        pdf.close()

    out_path = os.path.join(job_dir, "export.docx")
    doc.save(out_path)

    return FileResponse(open(out_path, "rb"), as_attachment=True, filename="export.docx")

@api_view(['POST'])
def process_tool(request, tool_name):
    print(f"--- Processing Tool: {tool_name} ---")
    try:
        files = request.FILES.getlist('files')
        if not files: return JsonResponse({'error': 'No files uploaded'}, status=400)

        params = {
            'custom_name': request.POST.get('custom_name', 'document'),
            'page_range': request.POST.get('page_range', ''),
            'page_order': request.POST.get('page_order', ''),
            'page_data': request.POST.get('page_data', ''), 
            'level': request.POST.get('level', 'recommended'),
            'angle': request.POST.get('angle', 0),
            'password': request.POST.get('password', ''),
            'text': request.POST.get('text', ''),
            'position': request.POST.get('position', 'bottom-center'),
            'title': request.POST.get('title', ''),
            'author': request.POST.get('author', ''),
        }

        result, filename = None, "output.pdf"
        if tool_name == 'split':
            return JsonResponse(
            {'error': 'Split must be handled via /prepare_result'},
        status=400
    )



            if params['page_data']:
                # Check if this is an advanced split operation
                try:
                    page_data_obj = json.loads(params['page_data'])
                    if isinstance(page_data_obj, dict) and ('mode' in page_data_obj or 'splitMarkers' in page_data_obj):
                        # This is an advanced split operation
                        result, filename = services.process_advanced_split(files[0], params['page_data'], params['custom_name'])
                    else:
                        # This is a regular visual split
                        result, filename = services.process_visual_split(files[0], params['page_data'], params['custom_name'])
                except json.JSONDecodeError:
                    # If JSON parsing fails, fall back to regular visual split
                    result, filename = services.process_visual_split(files[0], params['page_data'], params['custom_name'])
            else:
                result, filename = services.split_pdf(files[0], params['page_range'], params['custom_name'])
        
        elif tool_name == 'merge': result, filename = services.merge_pdfs(files)
        elif tool_name == 'compress': result, filename = services.compress_pdf(files[0], params['level'])
        elif tool_name == 'rotate': result, filename = services.rotate_pdf(files[0], params['angle'])
        elif tool_name == 'remove-pages': result, filename = services.remove_pages(files[0], params['page_range'])
        elif tool_name == 'reorder': result, filename = services.reorder_pages(files[0], params['page_order'])
        elif tool_name == 'lock': result, filename = services.lock_pdf(files[0], params['password'])
        elif tool_name == 'unlock': result, filename = services.unlock_pdf(files[0], params['password'])
        elif tool_name == 'watermark': result, filename = services.watermark_pdf(files[0], params['text'])
        elif tool_name == 'page-numbers': result, filename = services.add_page_numbers(files[0], params['position'])
        elif tool_name == 'metadata': result, filename = services.edit_metadata(files[0], params['title'], params['author'])
        
        elif tool_name == 'extract-text': result, filename = services.extract_text(files[0])
        elif tool_name == 'pdf-to-excel': result, filename = services.pdf_to_excel(files[0])
        elif tool_name == 'pdf-to-json': result, filename = services.pdf_to_json(files[0])
        elif tool_name == 'img-to-pdf': result, filename = services.images_to_pdf(files)
        elif tool_name == 'word-to-pdf': result, filename = services.word_to_pdf(files[0])
        elif tool_name == 'ppt-to-pdf': result, filename = services.ppt_to_pdf(files[0])
        elif tool_name == 'excel-to-pdf': result, filename = services.excel_to_pdf(files[0])
        elif tool_name == 'html-to-pdf': result, filename = services.html_to_pdf(files[0])
        elif tool_name == 'txt-to-pdf': result, filename = services.text_to_pdf(files[0])
        elif tool_name == 'ocr': result, filename = services.ocr_pdf(files[0])
        
        elif tool_name == 'extract-images':
            result, filename = services.extract_images_from_pdf(files[0])
            response = FileResponse(result, as_attachment=True, filename=filename)
            response['Content-Type'] = 'application/zip'
            return response

        else: return JsonResponse({'error': 'Tool not found'}, status=404)

        response = FileResponse(result, as_attachment=True, filename=filename)
        return response

    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

