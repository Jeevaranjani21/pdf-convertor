import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Login from './Login';
import './App.css';
import * as XLSX from "xlsx";
function App() {

  const API_BASE = "http://127.0.0.1:8000";

const toAbsUrl = (u) => {
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return API_BASE + (u.startsWith("/") ? u : `/${u}`);
};

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [username, setUsername] = useState("");

  const [selectedTool, setSelectedTool] = useState(null);
  const [activeCategory, setActiveCategory] = useState("Management");
  const [files, setFiles] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
 const [downloadNames, setDownloadNames] = useState({}); // {index: "custom_name.pdf"}
const [openMenuIndex, setOpenMenuIndex] = useState(null); // dropdown open row
const [originalNames, setOriginalNames] = useState([]); // ["a.pdf","b.pdf"...]
const [bulkOpen, setBulkOpen] = useState(true);
const [bulkText, setBulkText] = useState("");
  // --- VISUAL EDITOR STATE ---
  // ✅ Preview modal state
const [bulkNamesText, setBulkNamesText] = useState("");
const [autoRenameOpen, setAutoRenameOpen] = useState(false);

const [exportOpen, setExportOpen] = useState(false);

const [isPreviewOpen, setIsPreviewOpen] = useState(false);
const [previewIndex, setPreviewIndex] = useState(0); // index in pageObjects order

  const [thumbnails, setThumbnails] = useState([]);
  const [pageObjects, setPageObjects] = useState([]);
  const [draggedPageId, setDraggedPageId] = useState(null);
  const [isVisualMode, setIsVisualMode] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);

  // --- NAVIGATION STATE (your "new page") ---
  const [view, setView] = useState("editor"); // "editor" | "download"
  const [downloadJob, setDownloadJob] = useState(null);
const [originalDownloadNames, setOriginalDownloadNames] = useState(null);

  // --- INPUTS ---
  const [splitRange, setSplitRange] = useState("");
  const [customName, setCustomName] = useState("document");
  const [compressionLevel, setCompressionLevel] = useState("recommended");
  const [password, setPassword] = useState("");
  const [rotation, setRotation] = useState(90);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [pagePosition, setPagePosition] = useState("bottom-center");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaAuthor, setMetaAuthor] = useState("");

  const [rangeInput, setRangeInput] = useState("");
  const [selectedPages, setSelectedPages] = useState([]);
  const [zoomLevel, setZoomLevel] = useState(1);

  // toolbar states
  const [activeTab, setActiveTab] = useState("split");
  const [splitAfterEvery, setSplitAfterEvery] = useState(false);
  const [splitAfterValue, setSplitAfterValue] = useState(1);
  const [splitMarkers, setSplitMarkers] = useState(new Set());

  const handleLogin = (role, user) => {
    setIsAuthenticated(true);
    setUserRole(role);
    setUsername(user);
    setActiveCategory("Management");
    setSelectedTool(null);
    setView("editor");
    setDownloadJob(null);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole("");
    setUsername("");
    setFiles(null);
    setSelectedTool(null);
    setIsVisualMode(false);
    setView("editor");
    setDownloadJob(null);
  };

  const resetToEditor = () => {
    setView("editor");
    setDownloadJob(null);
    setOriginalDownloadNames(null);

  };

  const resetToolState = () => {
    setFiles(null);
    setIsVisualMode(false);
    setThumbnails([]);
    setPageObjects([]);
    setSelectedPage(null);
    setSelectedPages([]);
    setSplitMarkers(new Set());
    setDraggedPageId(null);
  };


  const fetchHistory = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:8000/history/');
      setHistory(res.data);
    } catch (err) {}
  };

  useEffect(() => {
    if (activeCategory === "History" && userRole === 'admin') fetchHistory();
  }, [activeCategory, userRole]);

 useEffect(() => {
  const close = (e) => {
    // ✅ If click is inside menus / export / rename panel, do NOTHING
    if (e.target.closest(".menu")) return;
    if (e.target.closest(".export-wrap")) return;
    if (e.target.closest(".auto-rename-panel")) return;

    setOpenMenuIndex(null);
    setExportOpen(false);
  };

  window.addEventListener("click", close);
  return () => window.removeEventListener("click", close);
}, []);


     useEffect(() => {
  if (view !== "download") return;
  if (!downloadJob?.results?.length) return;
  if (originalDownloadNames) return;

  const snap = {};
  downloadJob.results.forEach((f, i) => {
    snap[i] = f.name;
  });
  setOriginalDownloadNames(snap);

  // initialize editable names ONCE
  setDownloadNames((prev) => {
    if (prev && Object.keys(prev).length) return prev;

    const init = {};
    downloadJob.results.forEach((f, i) => {
      init[i] = f.name;
    });
    return init;
  });
}, [view, downloadJob, originalDownloadNames]);

useEffect(() => {
  if (view !== "download") return;
  if (!downloadJob?.results?.length) return;
  if (originalDownloadNames) return;

  const snap = {};
  downloadJob.results.forEach((f, i) => (snap[i] = f.name || `file_${i + 1}.pdf`));
  setOriginalDownloadNames(snap);

  // also init editable map once
  setDownloadNames((prev) => {
    if (prev && Object.keys(prev).length) return prev;
    return { ...snap };
  });
}, [view, downloadJob, originalDownloadNames]);

  
useEffect(() => {
  document.body.classList.toggle("extract-mode", activeTab === "extract");
  return () => document.body.classList.remove("extract-mode");
}, [activeTab]);


if (!isAuthenticated) return <Login onLogin={handleLogin} />;




  // ✅ HARD NAVIGATION: when view is download, show ONLY download page
// ✅ HARD NAVIGATION: when view is download, show ONLY download page
if (view === "download" && downloadJob) {
// ===============================
// ✅ AUTO RENAME (Download Page)
// ===============================
const normalizePdfName = (name) => {
  let n = (name || "").trim();
  if (!n) return "";
  if (!n.toLowerCase().endsWith(".pdf")) n += ".pdf";
  return n;
};

const parseBulkLines = (text) => {
  return (text || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
};

// ✅ Snapshot original names ONCE when entering download view

// ✅ Apply names from textarea -> updates UI map (downloadNames)
const applyBulkNames = () => {
  if (!downloadJob?.results?.length) return;

  const lines = parseBulkLines(bulkText);
  setDownloadNames((prev) => {
    const next = { ...(prev || {}) };
    for (let i = 0; i < downloadJob.results.length; i++) {
      if (lines[i]) next[i] = normalizePdfName(lines[i]);
    }
    return next;
  });
};

// ✅ Reset names -> restore snapshot
const resetBulkNames = () => {
  if (!originalDownloadNames) return;
  setDownloadNames({ ...originalDownloadNames });
  setBulkText("");
};

// ✅ Excel (.xlsx) -> read Column A and fill textarea
const onExcelNamesPicked = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

    const names = rows
      .map((r) => (r?.[0] ?? "").toString().trim())
      .filter(Boolean);

    setBulkText(names.join("\n"));
  } catch (err) {
    console.error("Excel parse failed", err);
    alert("Failed to read Excel. Make sure Column A has names.");
  } finally {
    e.target.value = ""; // allow same file re-pick
  }
};


  const zipLink =
    downloadJob.zipUrl ||
    downloadJob.zip_url ||
    downloadJob.zip ||
    downloadJob.zip_path ||
    null;

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand"><span>⚡</span> PDF Pro</div>

        <div className="nav-menu">
          <div
            className="user-info"
            style={{ padding: "10px", fontSize: "12px", color: "#94A3B8" }}
          >
            👤 {username} ({userRole.toUpperCase()})
          </div>

          {["Management", "Convert", "Security"].map((cat) => (
            <div
              key={cat}
              className={`nav-item ${activeCategory === cat ? "active" : ""}`}
              onClick={() => {
                setActiveCategory(cat);
                setSelectedTool(null);
                resetToolState();
                resetToEditor();
              }}
            >
              {cat === "Management" ? "📄 Organize" : cat === "Convert" ? "🔄 Convert" : "🛡️ Security"}
            </div>
          ))}

          {userRole === "admin" && (
            <div
              className={`nav-item ${activeCategory === "History" ? "active" : ""}`}
              onClick={() => {
                setActiveCategory("History");
                setSelectedTool(null);
                resetToolState();
                resetToEditor();
              }}
            >
              🕒 History (Admin)
            </div>
          )}

          <div
            className="nav-item logout"
            onClick={handleLogout}
            style={{ marginTop: "auto", color: "#EF4444" }}
          >
            🚪 Logout
          </div>
        </div>
      </div>

      <div className="main-content download-page">
        {/* ✅ header */}
        <div className="download-topbar">
          <button className="back-btn-small" onClick={resetToEditor}>
            ← Back to Editor
          </button>
          <h2 className="download-title">Your files are ready</h2>
        </div>

        {/* ✅ TWO COLUMNS: left list + right panel */}
        <div className="download-layout">
          {/* LEFT */}
        <div className="download-left">
  {/* ✅ Auto Rename box */}
<div className="bulk-rename auto-rename-panel">

    <button
      type="button"
      className="bulk-toggle"
      onClick={() => setBulkOpen(v => !v)}
    >
      <span>Auto rename files</span>
      <span className={`chev ${bulkOpen ? "open" : ""}`}>▼</span>
    </button>

    {bulkOpen && (
      <div className="bulk-body">
        <label className="bulk-label">Paste names (one per line):</label>
        <textarea
          className="bulk-textarea"
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={`chapter 1\nchapter 2\nchapter 3`}
        />

        <div className="bulk-actions">
  <button type="button" className="panel-secondary" onClick={applyBulkNames}>
  Apply now
</button>

<button type="button" className="panel-secondary" onClick={resetBulkNames}>
  Reset
</button>
</div>


        <div className="bulk-excel">
          <div className="bulk-excel-title">Upload Excel (.xlsx) with names in Column A</div>
          <input
            type="file"
            accept=".xlsx"
           onChange={onExcelNamesPicked}

          />
          <div className="bulk-excel-tip">
            Tip: Put names in first column (A), one name per row.
          </div>
        </div>
      </div>
    )}
  </div>

  {/* ✅ Scrollable list */}
  <div className="download-list-scroll">
    {(downloadJob.results || []).map((f, idx) => {
      const displayName = downloadNames[idx] || f.name;

      return (
        <div className="file-row" key={idx}>
          <div className="file-thumb">PDF</div>

          <div className="file-info">
            <input
  className="rename-input-2"
  value={downloadNames[idx] ?? f.name}
  onChange={(e) => {
    const val = e.target.value;
    setDownloadNames(prev => ({ ...(prev || {}), [idx]: val }));
  }}
/>

            <div className="file-sub">
              {(f.size / 1024).toFixed(1)} KB • <span className="done-dot">Done</span>
            </div>
          </div>

          <div className="file-actions">
            <a className="icon-btn" href={f.url} download={displayName} title="Download">
              ⬇
            </a>

            <div className="menu-wrap">
              <button
                className="icon-btn"
                title="More"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpenMenuIndex(openMenuIndex === idx ? null : idx);
                }}
              >
                ▾
              </button>

              {openMenuIndex === idx && (
                <div className="menu" onClick={(e) => e.stopPropagation()}>
                  <a className="menu-item" href={f.url} download={displayName}>
                    Download
                  </a>

                  <button
                    className="menu-item"
                    onClick={() => {
                      navigator.clipboard.writeText(f.url);
                      alert("Link copied!");
                      setOpenMenuIndex(null);
                    }}
                  >
                    Copy link
                  </button>

                  <button className="menu-item" onClick={() => alert("Google Drive OAuth needed")}>
                    Save to Google Drive
                  </button>

                  <button className="menu-item" onClick={() => alert("OneDrive OAuth needed")}>
                    Save to OneDrive
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    })}
  </div>
</div>

          {/* RIGHT */}
          <div className="download-right">
            <div className="done-panel">
              <div className="done-head">
                <div className="done-check">✓</div>
                <div>
                  <div className="done-title">Done</div>
                  <div className="done-sub">{(downloadJob.results || []).length} files</div>
                </div>
              </div>

              {zipLink ? (
                <a className="panel-primary" href={toAbsUrl(zipLink)} target="_blank" rel="noreferrer">
                  ⬇ Download Now (ZIP)
                </a>
              ) : (
                <div style={{ fontSize: 12, color: "#B45309", marginBottom: 10 }}>
                  ZIP not available (backend didn’t return zipUrl).
                </div>
              )}

              <div className="export-wrap">
                <button
                  className="panel-secondary export-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setExportOpen(!exportOpen);
                  }}
                >
                  Export As ▾
                </button>

                {exportOpen && (
                  <div className="menu export-menu" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="menu-item"
                      onClick={() => {
                        if (zipLink) window.location.href = toAbsUrl(zipLink);
                        setExportOpen(false);
                      }}
                    >
                      PDF (ZIP)
                    </button>

                    <button
                      className="menu-item"
                      onClick={() => {
                        window.open(`${API_BASE}/export/${downloadJob.jobId}/word/`, "_blank");
                        setExportOpen(false);
                      }}
                    >
                      Word (DOCX)
                    </button>

                    <button
                      className="menu-item"
                      onClick={() => {
                        window.open(`${API_BASE}/export/${downloadJob.jobId}/text/`, "_blank");
                        setExportOpen(false);
                      }}
                    >
                      Text (TXT)
                    </button>
                  </div>
                )}
              </div>

              <div className="panel-row">
                <button className="panel-mini">Share</button>
                <button className="panel-mini danger">Delete</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



  // --------------------- EDITOR VIEW BELOW ---------------------
  const openPreview = (index) => {
  setPreviewIndex(index);
  setIsPreviewOpen(true);
};

const closePreview = () => setIsPreviewOpen(false);

const prevPreview = () => {
  setPreviewIndex((i) => Math.max(0, i - 1));
};

const nextPreview = () => {
  setPreviewIndex((i) => Math.min(pageObjects.length - 1, i + 1));
};

// ✅ Delete a page
const deletePage = (pageId) => {
  setPageObjects(prev => {
    const idxToRemove = prev.findIndex(p => p.id === pageId);
    if (idxToRemove === -1) return prev;

    // also remove from selection + markers
    setSelectedPages(sp => sp.filter(id => id !== pageId));
    setSplitMarkers(sm => {
      const ns = new Set(sm);
      ns.delete(pageId);
      return ns;
    });

    // if deleting selectedPage, clear it
    if (selectedPage?.id === pageId) setSelectedPage(null);

    // adjust preview modal index if needed
    if (isPreviewOpen) {
      setPreviewIndex(pi => {
        if (idxToRemove < pi) return pi - 1;
        if (idxToRemove === pi) return Math.max(0, pi - 1);
        return pi;
      });
    }

    const next = prev.filter(p => p.id !== pageId);
    return next;
  });
};

// ✅ Copy a page (duplicate same thumbnail + rotation)
const copyPage = (pageId) => {
  setPageObjects(prev => {
    const idx = prev.findIndex(p => p.id === pageId);
    if (idx === -1) return prev;

    const original = prev[idx];

    // create a new thumbnail entry (duplicate)
    setThumbnails(tprev => [...tprev, tprev[original.idx]]);

    const newThumbIdx = thumbnails.length; // new position at end
    const duplicate = {
      ...original,
      id: Date.now() + Math.random(),
      idx: newThumbIdx,
      label: original.label || `Page ${idx + 1}`,
      rotation: original.rotation || 0,
    };

    // insert duplicate right after original in pageObjects order
    const next = [...prev];
    next.splice(idx + 1, 0, duplicate);
    return next;
  });
};
const normalizeBaseName = (s) => {
  if (!s) return "";
  let name = String(s).trim();
  // remove .pdf if user typed it
  name = name.replace(/\.pdf$/i, "");
  return name;
};

  const handleFileUpload = async (e) => {
    const uploadedFiles = e.target.files;
    setFiles(uploadedFiles);

    if (selectedTool === 'split' && uploadedFiles.length > 0) {
      setLoading(true);
      const formData = new FormData();
      formData.append('files', uploadedFiles[0]);

      try {
        const res = await axios.post('http://127.0.0.1:8000/preview/', formData);
        if (res.data.images) {
          setThumbnails(res.data.images);
          const initPages = res.data.images.map((_, idx) => ({
            id: Date.now() + Math.random(),
            idx,
            label: `Page ${idx + 1}`,
            rotation: 0
          }));
          setPageObjects(initPages);
          setIsVisualMode(true);
          setSelectedPage(initPages[0]);
        }
      } catch (error) {
        console.error("Visual Preview failed", error);
      } finally {
        setLoading(false);
      }
    }
  };
const handleScissorsClick = (e, pageId) => {
  e.stopPropagation();

  // ✅ DO NOT allow split markers in Extract mode
  if (activeTab === "extract") return;

  setSplitMarkers(prev => {
    const newSet = new Set(prev);
    if (newSet.has(pageId)) newSet.delete(pageId);
    else newSet.add(pageId);
    return newSet;
  });
};


  const handleReorder = (fromId, toId) => {
    const updatedPages = [...pageObjects];
    const fromIndex = updatedPages.findIndex(p => p.id === fromId);
    const toIndex = updatedPages.findIndex(p => p.id === toId);
    if (fromIndex === -1 || toIndex === -1) return;

    const [movedItem] = updatedPages.splice(fromIndex, 1);
    updatedPages.splice(toIndex, 0, movedItem);
    setPageObjects(updatedPages);
  };

  const scrollToPage = (pageId) => {
    const pageElement = document.getElementById(`page-card-${pageId}`);
    if (pageElement) pageElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };
const handlePageSelect = (page, e) => {
  e.preventDefault();
  e.stopPropagation();

  setSelectedPage(page);
if (activeTab === "extract") {
  setSelectedPages(prev => {
    const s = new Set(prev);
    if (s.has(page.id)) s.delete(page.id);
    else s.add(page.id);
    return Array.from(s);
  });
  return;
}


  scrollToPage(page.id);
};


  const buildAdvancedSplitConfig = () => {
    const pages = pageObjects.map((p, i) => ({
      id: p.id,
      sourceFileId: "original",
      sourcePageIndex: p.idx,
      rotation: p.rotation || 0,
      label: p.label || `Page ${i + 1}`,
    }));

    const markerIndexes = Array.from(splitMarkers)
      .map(pageId => pageObjects.findIndex(p => p.id === pageId))
      .filter(i => i >= 0);

    return {
      mode: activeTab === "extract" ? "extract" : "split",
      pages,
      splitMarkers: markerIndexes,
      autoSplitEvery: splitAfterEvery ? splitAfterValue : 0,
      selectedForExtract:
        activeTab === "extract"
          ? selectedPages
              .map(pageId => {
                const p = pageObjects.find(x => x.id === pageId);
                return p ? p.idx : null;
              })
              .filter(v => v !== null)
          : [],
    };
  };
  // ✅ Add a blank page (creates a placeholder thumbnail/card)
const handleAddBlankPage = () => {
  // create a new page object at the end
  const newIdx = pageObjects.length; // "virtual" page index
  const newPage = {
    id: Date.now() + Math.random(),
    idx: newIdx,
    label: `Page ${newIdx + 1}`,
    rotation: 0,
    isBlank: true, // marker so we can render a blank preview
  };

  setPageObjects(prev => [...prev, newPage]);

  // add a placeholder thumbnail so thumbnails[page.idx] won't break
  // (you can replace this with a real generated blank page preview later)
  const blankSvg = encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="800">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <rect x="30" y="30" width="540" height="740" fill="none" stroke="#cbd5e1" stroke-width="4"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        fill="#64748b" font-size="28" font-family="Arial">Blank Page</text>
    </svg>
  `);
  const blankDataUrl = `data:image/svg+xml;charset=utf-8,${blankSvg}`;

  setThumbnails(prev => {
    const next = [...prev];
    next[newIdx] = blankDataUrl;
    return next;
  });
};
// ✅ Rotate ALL pages
const rotateAllPages = (delta) => {
  setPageObjects(prev =>
    prev.map(p => ({
      ...p,
      rotation: ((p.rotation || 0) + delta + 360) % 360
    }))
  );
};

const handleRotateAllLeft = () => rotateAllPages(-90);
const handleRotateAllRight = () => rotateAllPages(90);


// ✅ Add another PDF document (select file and append pages)
const handleAddDocument = () => {
  // trigger hidden file input
  document.getElementById("add-doc-input")?.click();
};

const onAddDocumentPicked = async (e) => {
  const picked = e.target.files?.[0];
  if (!picked) return;

  try {
    setLoading(true);
    const formData = new FormData();
    formData.append("files", picked);

    // reuse your preview endpoint
    const res = await axios.post("http://127.0.0.1:8000/preview/", formData);

    if (res.data.images?.length) {
      const startIdx = thumbnails.length;

      // append thumbnails
      setThumbnails(prev => [...prev, ...res.data.images]);

      // append pageObjects with shifted idx values
      setPageObjects(prev => {
        const added = res.data.images.map((_, i) => ({
          id: Date.now() + Math.random() + i,
          idx: startIdx + i,
          label: `Page ${startIdx + i + 1}`,
          rotation: 0,
          sourceFileId: "added", // optional
        }));
        return [...prev, ...added];
      });
    }
  } catch (err) {
    console.error("Add document preview failed", err);
    alert("Failed to add document. Check console/backend.");
  } finally {
    setLoading(false);
    // reset input so selecting same file again works
    e.target.value = "";
  }
};


  // ✅ FINISH: prepare only, then navigate. NO DOWNLOAD.
  const handleFinish = async () => {
    if (!files || !files[0]) return alert("Upload a PDF first!");
      if (activeTab === "extract" && selectedPages.length === 0) {
    return alert("Select at least 1 page to extract.");
  }

    try {
      setLoading(true);

      const config = buildAdvancedSplitConfig();
      const formData = new FormData();
      formData.append("files", files[0]);
      formData.append("custom_name", customName || "document");
      formData.append("page_data", JSON.stringify(config));

      const res = await axios.post("http://127.0.0.1:8000/prepare_result/", formData);

      setDownloadJob(res.data);

const initialNames = (res.data.results || []).map(r => r.name);
setOriginalNames(initialNames);

setDownloadNames(() => {
  const obj = {};
  initialNames.forEach((name, i) => (obj[i] = name));
  return obj;
});


      setView("download");
    } catch (err) {
      console.error(err);
      alert("Finish failed. Check backend terminal/console.");
    } finally {
      setLoading(false);
    }
  };
  

  const toolCategories = [
    { id: "manage", title: "PDF Management", tools: [
      { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDFs.', icon: '🔗' },
      { id: 'split', name: 'Split/Edit PDF', desc: 'Visual Editor: Copy, Rename, Rotate.', icon: '✂️' },
      { id: 'remove-pages', name: 'Remove Pages', desc: 'Delete unwanted pages.', icon: '🗑️' },
      { id: 'reorder', name: 'Reorder Pages', desc: 'Rearrange page order.', icon: '🔀' },
      { id: 'rotate', name: 'Rotate PDF', desc: 'Rotate pages.', icon: '🔄' },
      { id: 'compress', name: 'Compress PDF', desc: 'Reduce file size.', icon: '📉' },
    ]},
    { id: "convert-to", title: "Convert To PDF", tools: [
      { id: 'img-to-pdf', name: 'Image to PDF', desc: 'JPG/PNG to PDF.', icon: '🖼️' },
      { id: 'word-to-pdf', name: 'Word to PDF', desc: 'DOCX to PDF.', icon: '📝' },
      { id: 'ppt-to-pdf', name: 'PPT to PDF', desc: 'PPTX to PDF.', icon: '📊' },
      { id: 'excel-to-pdf', name: 'Excel to PDF', desc: 'XLSX to PDF.', icon: '📗' },
      { id: 'html-to-pdf', name: 'HTML to PDF', desc: 'Webpage to PDF.', icon: '🌐' },
      { id: 'txt-to-pdf', name: 'Text to PDF', desc: 'TXT to PDF.', icon: '📜' },
    ]},
    { id: "convert-from", title: "Convert From PDF", tools: [
      { id: 'extract-images', name: 'Extract Images', desc: 'Save all images as ZIP.', icon: '🖼️' },
      { id: 'extract-text', name: 'PDF to Text', desc: 'Get raw text.', icon: '📝' },
      { id: 'pdf-to-excel', name: 'PDF to Excel', desc: 'Extract Tables.', icon: '📊' },
      { id: 'pdf-to-json', name: 'PDF to JSON', desc: 'Extract Data.', icon: '💻' },
      { id: 'ocr', name: 'OCR PDF', desc: 'Scanned to Text.', icon: '👁️' },
    ]},
    { id: "security", title: "Security & Metadata", tools: [
      { id: 'lock', name: 'Lock PDF', desc: 'Encrypt with password.', icon: '🔒' },
      { id: 'unlock', name: 'Unlock PDF', desc: 'Remove password.', icon: '🔓' },
      { id: 'watermark', name: 'Watermark', desc: 'Add text stamp.', icon: '©️' },
      { id: 'page-numbers', name: 'Page Numbers', desc: 'Add page numbers.', icon: '🔢' },
      { id: 'metadata', name: 'Edit Metadata', desc: 'Update Title & Author.', icon: '🏷️' },
    ]}
  ];

  const allTools = toolCategories.flatMap(cat => cat.tools);
  const filteredCategories = toolCategories.filter(cat => cat.title.includes(activeCategory));

  const handleProcess = async () => {
    if (selectedTool === "split") return;

    if (selectedTool === "split") {
      return alert("Use the Finish button for Split/Extract.");
    }

    if (!files) return alert("Please upload files first!");
    setLoading(true);

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) formData.append('files', files[i]);

    if (selectedTool === 'remove-pages') formData.append('page_range', splitRange);
    if (selectedTool === 'reorder') formData.append('page_order', splitRange);
    if (selectedTool === 'compress') formData.append('level', compressionLevel);
    if (selectedTool === 'rotate') formData.append('angle', rotation);
    if (selectedTool === 'lock' || selectedTool === 'unlock') formData.append('password', password);
    if (selectedTool === 'watermark') formData.append('text', watermarkText);
    if (selectedTool === 'page-numbers') formData.append('position', pagePosition);
    if (selectedTool === 'metadata') { formData.append('title', metaTitle); formData.append('author', metaAuthor); }

    try {
      const url =
        selectedTool === "split"
          ? null
          : `http://127.0.0.1:8000/process/${selectedTool}/`;

      if (!url) return;

      const response = await axios.post(url, formData, { responseType: 'blob' });

      // if server returned JSON error, show it
      if (response.data.type === 'application/json') {
        const text = await response.data.text();
        alert("Server Error: " + JSON.parse(text).error);
        return;
      }

      let extension = '.pdf';
      if (selectedTool === 'extract-images') extension = '.zip';
      if (selectedTool === 'pdf-to-excel') extension = '.csv';
      if (selectedTool === 'pdf-to-json') extension = '.json';
      if (selectedTool === 'extract-text') extension = '.txt';

      const linkUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = linkUrl;
      link.setAttribute('download', `${customName || 'result'}${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Download failed", error);
      alert("Error processing file. Check terminal for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand"><span>⚡</span> PDF Pro</div>
        <div className="nav-menu">
          <div className="user-info" style={{padding: '10px', fontSize:'12px', color:'#94A3B8'}}>
            👤 {username} ({userRole.toUpperCase()})
          </div>

          {["Management", "Convert", "Security"].map(cat => (
            <div
              key={cat}
              className={`nav-item ${activeCategory === cat ? "active" : ""}`}
              onClick={() => {
                setActiveCategory(cat);
                setSelectedTool(null);
                resetToolState();
                resetToEditor();
              }}
            >
              {cat === "Management" ? "📄 Organize" : cat === "Convert" ? "🔄 Convert" : "🛡️ Security"}
            </div>
          ))}

          {userRole === 'admin' && (
            <div
              className={`nav-item ${activeCategory === "History" ? "active" : ""}`}
              onClick={() => {
                setActiveCategory("History");
                setSelectedTool(null);
                resetToolState();
                resetToEditor();
              }}
            >
              🕒 History (Admin)
            </div>
          )}

          <div className="nav-item logout" onClick={handleLogout} style={{marginTop: 'auto', color: '#EF4444'}}>
            🚪 Logout
          </div>
        </div>
      </div>

      <div className="main-content">
        {/* Tools grid */}
        {!selectedTool && activeCategory !== "History" && (
          <div className="tools-wrapper">
            {filteredCategories.map((cat, idx) => (
              <div key={idx}>
                <div className="section-title">{cat.title}</div>
                <div className="tool-grid">
                  {cat.tools.map(tool => (
                    <div key={tool.id} className="tool-card" onClick={() => setSelectedTool(tool.id)}>
                      <div className="icon">{tool.icon}</div>
                      <h3>{tool.name}</h3>
                      <p>{tool.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* History */}
        {activeCategory === "History" && userRole === 'admin' && !selectedTool && (
          <div className="history-view">
            <h2>Global File History</h2>
            <table className="history-table">
              <thead><tr><th>File</th><th>Tool</th><th>Date</th></tr></thead>
              <tbody>
                {history.map((h, i) => <tr key={i}><td>{h.file}</td><td>{h.tool}</td><td>{h.date}</td></tr>)}
              </tbody>
            </table>
          </div>
        )}

        {/* Workspace */}
        {selectedTool && (
          <div className="workspace">
            <div className="workspace-header-sticky">
              <button
                className="back-btn-small"
                onClick={() => {
                  setSelectedTool(null);
                  resetToolState();
                  resetToEditor();
                }}
              >
                ← Back
              </button>
              <h2 className="workspace-title">{allTools.find(t => t.id === selectedTool)?.name}</h2>
            </div>

            {!files && (
              <div className="upload-area">
                {selectedTool === 'split' ? (
                  <div className="modern-upload-container">
                    <h2 className="split-title">Split PDF</h2>
                    <div className="upload-box">
                      <div className="pdf-icon">📄</div>
                      <button
                        className="primary-upload-btn"
                        onClick={() => document.querySelector(`input[type="file"][data-tool="${selectedTool}"]`).click()}
                      >
                        <span className="file-icon">📁</span>
                        CHOOSE FILES
                        <span className="dropdown-arrow">▼</span>
                      </button>
                      <input
                        type="file"
                        data-tool={selectedTool}
                        multiple={['merge','img-to-pdf'].includes(selectedTool)}
                        onChange={handleFileUpload}
                        style={{display: 'none'}}
                      />
                      <p className="helper-text">or drop files here</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <input type="file" multiple={['merge','img-to-pdf'].includes(selectedTool)} onChange={handleFileUpload} />
                    <div className="upload-content"><p>📂 Click to Upload</p></div>
                  </>
                )}
              </div>
            )}

            {/* Visual Editor */}
            {files && selectedTool === 'split' && isVisualMode && (
              <div className="visual-editor-container">
                <div className="combined-toolbar">
                  <div className="left-group">
                    <div className="tab-buttons">
                      <button
  className={`tab-btn ${activeTab === 'split' ? 'active' : ''}`}
  onClick={() => {
    setActiveTab('split');
    setSelectedPages([]); // clear extract selection
  }}
>
  Split
</button>

<button
  className={`tab-btn ${activeTab === 'extract' ? 'active' : ''}`}
  onClick={() => {
    setActiveTab('extract');
    setSplitMarkers(new Set());      // clear split markers
    setSplitAfterEvery(false);       // optional: turn off auto split
  }}
>
  Extract
</button>

                    </div>
                  </div>

                  <div className="right-group">
                    <div className="rotate-buttons">
  <button
    type="button"
    className="rotate-btn"
    title="Rotate all pages left"
    onClick={handleRotateAllLeft}
    disabled={loading}
  >
    ⟲
  </button>

  <button
    type="button"
    className="rotate-btn"
    title="Rotate all pages right"
    onClick={handleRotateAllRight}
    disabled={loading}
  >
    ⟳
  </button>
</div>

                    <div className="add-dropdown">
  <button type="button" className="add-btn">
    ➕ Add <span className="dropdown-caret">▼</span>
  </button>

  <div className="dropdown-content">
    <div className="dropdown-item" onClick={handleAddBlankPage}>
      Add blank page
    </div>
    <div className="dropdown-item" onClick={handleAddDocument}>
      Add document
    </div>
  </div>

  {/* hidden input for adding a document */}
  <input
    id="add-doc-input"
    type="file"
    accept="application/pdf"
    style={{ display: "none" }}
    onChange={onAddDocumentPicked}
  />
</div>

                    <div className="file-name-input">
                      <label>File Name: </label>
                      <input value={customName} onChange={e=>setCustomName(e.target.value)} className="filename-input" />
                      <span className="ext">.pdf</span>
                    </div>

                    <div className="split-after-control">
                      <label className="checkbox-label">
                        <input type="checkbox" checked={splitAfterEvery} onChange={() => setSplitAfterEvery(!splitAfterEvery)} />
                        Split after every
                      </label>

                      <div className="stepper-control">
                        <button className="stepper-btn" onClick={() => setSplitAfterValue(Math.max(1, splitAfterValue - 1))} disabled={!splitAfterEvery}>-</button>
                        <span className="stepper-value">{splitAfterValue}</span>
                        <button className="stepper-btn" onClick={() => setSplitAfterValue(splitAfterValue + 1)} disabled={!splitAfterEvery}>+</button>
                      </div>
                      <span className="stepper-label">pages</span>
                    </div>

                    {/* ✅ Finish uses handleFinish only */}
                    <button type="button" className="finish-btn" onClick={handleFinish} disabled={loading}>
                      {loading ? "Preparing..." : "Finish →"}
                    </button>
                  </div>
                </div>

                <div className="editor-body">
                  <div className="thumbnails-container">
                    <div className="thumbnails-grid-full">
  {(() => {
    // ✅ AUTO markers for UI (Split after every N pages)
    const autoSplitSet = new Set();

    if (activeTab === "split" && splitAfterEvery && Number(splitAfterValue) > 0) {
      const n = Number(splitAfterValue);

      // mark after every n pages: n-1, 2n-1, 3n-1... (except last page)
      for (let i = n - 1; i < pageObjects.length - 1; i += n) {
        autoSplitSet.add(pageObjects[i].id);
      }
    }

    return (
      <>
        {pageObjects.map((page, index) => {
          const COLUMNS = 5;
          const isLast = index === pageObjects.length - 1;
          const isEndOfRow = (index + 1) % COLUMNS === 0;
          const showBetween = !isLast && !isEndOfRow;

          // ✅ marker visible if manual OR auto
          const isMarked = splitMarkers.has(page.id) || autoSplitSet.has(page.id);

          return (
            <div key={`thumb-${page.id}`} className="thumb-wrap">
              {/* ✅ PAGE TILE */}
              <div className="thumbnail-item">
                <div
                  id={`page-card-${page.id}`}
                  draggable
                  onDragStart={() => setDraggedPageId(page.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleReorder(draggedPageId, page.id)}
                  onClick={(e) => handlePageSelect(page, e)}
                  className={`page-card ${
                    selectedPage && selectedPage.id === page.id ? "active-page" : ""
                  }${selectedPages.includes(page.id) ? " selected" : ""}${
                    isMarked ? " split-marker" : ""
                  }`}
                  style={{ position: "relative" }}
                >
                  <div className="img-wrapper">
                    <img
                      src={thumbnails[page.idx] || ""}
                      alt={`Page ${index + 1}`}
                      style={{ transform: `rotate(${page.rotation}deg)` }}
                    />
                  </div>

                  {/* ✅ Hover actions (keep handlers unchanged) */}
                  <div className="hover-actions" onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="hover-btn" title="Preview" onClick={() => openPreview(index)}>🔍</button>
                    <button type="button" className="hover-btn del" title="Delete" onClick={() => deletePage(page.id)}>🗑️</button>
                    <button type="button" className="hover-btn" title="Copy" onClick={() => copyPage(page.id)}>📄</button>
                  </div>

                  <div className="filename-tag">
                    {customName || "document"}-{index + 1}.pdf
                  </div>

                  <div className="page-number-centered">{index + 1}</div>
                </div>
              </div>

              {/* ✅ BETWEEN PAGES dashed line + circular scissors */}
              {activeTab === "split" && showBetween && (
                <div className="between-pages" aria-hidden="true">
                  <div className={`between-line ${isMarked ? "active" : ""}`} />
                  <button
                    type="button"
                    className={`between-scissors ${isMarked ? "active" : ""}`}
                    title="Split here"
                    onClick={(e) => handleScissorsClick(e, page.id)}
                  >
                    ✂
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* ✅ Add PDF Card at END */}
        <div className="thumbnail-item">
          <div
            className="page-card add-pdf-card"
            onClick={handleAddDocument}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") handleAddDocument();
            }}
          >
            <div className="add-pdf-inner">
              <div className="add-plus">+</div>
              <div className="add-title">Add PDF</div>
              <div className="add-sub">Click to upload & append pages</div>
            </div>

            <input
              id="add-doc-input"
              type="file"
              accept="application/pdf"
              style={{ display: "none" }}
              onChange={onAddDocumentPicked}
            />
          </div>
        </div>
      </>
    );
  })()}
</div>

                  </div>
                </div>

              </div>
            )}

            {/* Standard tools */}
            {files && selectedTool !== 'split' && (
              <div style={{marginTop:'30px', textAlign:'center'}}>
                {files && selectedTool !== 'split' && (
                  <button className="process-btn" onClick={handleProcess}>Download New PDF</button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
  {/* ✅ Preview Modal */}
{isPreviewOpen && pageObjects[previewIndex] && (
  <div className="preview-overlay" onClick={closePreview}>
    <div className="preview-modal" onClick={(e) => e.stopPropagation()}>

      <div className="preview-image-wrap">
        <img
          className="preview-image"
          src={thumbnails[pageObjects[previewIndex].idx] || ""}
          alt={`Preview ${previewIndex + 1}`}
          style={{ transform: `rotate(${pageObjects[previewIndex].rotation || 0}deg)` }}
        />
      </div>

      <div className="preview-bottom-bar">
        <button className="preview-nav" onClick={prevPreview} disabled={previewIndex === 0}>◀</button>

        <div className="preview-count">
          Page {previewIndex + 1} of {pageObjects.length}
        </div>

        <button className="preview-nav" onClick={nextPreview} disabled={previewIndex === pageObjects.length - 1}>▶</button>

        <button className="preview-close" onClick={closePreview} title="Close">✕</button>
      </div>

    </div>
  </div>
)}


      {/* ✅ IMPORTANT: this <style> is INSIDE the single returned root, so no JSX parse error */}
      <style>{`
      html, body {
  height: auto !important;
  overflow-y: auto !important;
}

body {
  margin: 0;
}

      .page-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}

.download-btn {
  background: #ECFEFF;
  border: 1px solid #67E8F9;
  color: #0891B2;
  border-radius: 4px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 14px;
}
.download-btn:hover {
  background: #CFFAFE;
}
.page-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  padding: 8px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f9fafb;
}

.page-label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

        .thumbnails-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 22px;
  justify-items: center;
}

        .page-card:hover { transform: translateY(-3px); box-shadow: 0 10px 15px rgba(0,0,0,0.1); }
        .page-header { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #F8FAFC; border-bottom: 1px solid #E2E8F0; }
        .page-num { font-size: 12px; font-weight: bold; color: #64748B; }
        .card-icons button { background: none; border: none; cursor: pointer; font-size: 16px; padding: 4px; border-radius: 4px; color: #475569; }
        .card-icons button:hover { background: #E2E8F0; color: #1E293B; }
        .card-icons .del-icon:hover { background: #FEE2E2; color: #DC2626; }
        .img-wrapper { height: 200px; background: #F1F5F9; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 10px; }
        .img-wrapper img { max-width: 100%; max-height: 100%; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: transform 0.3s ease; }
        
        /* NEW: Footer for Rename/Copy */
        .card-footer { 
  display: flex; 
  align-items: center;
  padding: 6px; 
  border-top: 1px solid #E2E8F0; 
  background: #fff; 
  gap: 6px; 
}

      .rename-input {
  flex: 1;
  min-width: 0;             
  padding: 5px 6px;
  font-size: 12px;
  border: 1px solid #CBD5E1;
  border-radius: 4px;
}

  .footer-buttons {
  display: flex;
  gap: 8px;
}
  .action-btn {
  width: 28px;
  height: 28px;
  min-width: 28px;
}

  display: flex;
  align-items: center;
  justify-content: center;

  transition: all 0.15s ease;
}
.action-btn:hover {
  background: #E5E7EB;
  transform: translateY(-1px);
}
.action-btn:active {
  transform: scale(0.95);
}
        .copy-btn {
  color: #374151;
}
       .copy-btn:hover {
  background: #DBEAFE;
}
        .download-btn {
  color: #2563EB;
}

.download-btn:hover {
  background: #CFFAFE;
}

        /* ... Other styles ... */
        .logout { cursor: pointer; border-top: 1px solid #334155; padding-top: 15px; margin-top: 20px; font-weight: bold; }
        .user-info { margin-bottom: 20px; font-weight: bold; text-align: center; border-bottom: 1px solid #334155; padding-bottom: 10px; }
        .visual-editor-container { 
          margin-top: 20px; 
          width: 100%; 
          display: flex;
          flex-direction: column;
          flex: 1;
          overflow: visible !important; 
        }
        
        .workspace {
          width: 100%;
          max-width: 1200px;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          flex: 1;
          overflow: visible !important; 
        }
        
        .workspace-header-sticky {
          display: flex;
          align-items: center;
          background: white;
          padding: 10px 20px;
          border-bottom: 1px solid #E2E8F0;
          position: sticky;
          top: 0;
          z-index: 100;
          gap: 15px;
        }
        
        .back-btn-small {
          background: #8B5CF6;
          color: white;
          border: none;
          padding: 8px 12px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        
        .workspace-title {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
          color: #1e293b;
        }
        
        .main-content {
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 0;
          flex: 1;
          overflow:visible !important; 
        }
        
        .editor-body {
          flex: 1;
          overflow-y: auto;
          overflow-x: visible !important; 
        }
        
        
        .editor-toolbar { 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          background: #F1F5F9; 
          padding: 15px; 
          margin-bottom: 20px; 
          border: 1px solid #E2E8F0; 
          border-radius: 0; 
          width: 100%;
        }
        .filename-input { padding: 8px; border: 1px solid #CBD5E1; border-radius: 4px; font-size: 14px; width: 200px; }
        .process-btn { background: #2563EB; color: white; border: none; padding: 12px 30px; font-size: 16px; border-radius: 6px; cursor: pointer; font-weight: bold; }
        .back-btn { background: #8B5CF6; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; margin-bottom: 15px; }
        .history-table { width: 100%; border-collapse: collapse; background: white; margin-top: 20px; }
        .history-table th { text-align: left; padding: 12px; background: #F1F5F9; border-bottom: 2px solid #E2E8F0; }
        .history-table td { padding: 12px; border-bottom: 1px solid #E2E8F0; }
        .upload-area {
          background: transparent;
          border: none;
          padding: 0;
        }
        
        .standard-options { background: #F8FAFC; padding: 20px; border-radius: 8px; border: 1px solid #E2E8F0; max-width: 500px; margin: 0 auto; text-align: left; }
        .input-group { margin-bottom: 15px; }
        .input-group label { display: block; font-weight: 600; margin-bottom: 5px; color: #334155; }
        .text-input, select { width: 100%; padding: 10px; border: 1px solid #CBD5E1; border-radius: 6px; font-size: 14px; }
        
        /* Modern Split PDF Upload Interface */
        .modern-upload-container {
          width: 100%;
          max-width: 600px;
          margin: 40px auto;
          text-align: center;
        }
        
        .split-title {
          color: #1e293b;
          font-weight: bold;
          margin-bottom: 30px;
          font-size: 28px;
        }
        
        .upload-box {
          background-color: #8B5CF6; /* Soft purple/violet */
          border-radius: 16px;
          padding: 40px 20px;
          margin: 0 auto;
          width: 90%;
          max-width: 500px;
          position: relative;
          border: 2px solid white;
        }
        
        .pdf-icon {
          font-size: 60px;
          margin-bottom: 20px;
          animation: float 3s ease-in-out infinite;
        }
        
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        
        .primary-upload-btn {
          background-color: white;
          color: #8B5CF6;
          border: none;
          border-radius: 50px;
          padding: 14px 28px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin: 20px auto;
          width: fit-content;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        
        .primary-upload-btn:hover {
          background-color: #f3f4f6;
          transform: translateY(-2px);
          box-shadow: 0 6px 8px rgba(0, 0, 0, 0.15);
        }
        
        .file-icon { font-size: 18px; }
        
        .dropdown-arrow { font-size: 12px; margin-left: auto; }
        
        .helper-text { color: rgba(255, 255, 255, 0.8); font-size: 14px; margin-top: 15px; }
        
        /* Combined Toolbar Styles */
        .combined-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 20px;
          background: #F1F5F9;
          margin-bottom: 20px;
          border: 1px solid #E2E8F0;
          border-radius: 0;
          width: 100%;
        }
        
        .file-name-input {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .file-name-input label { margin: 0; font-size: 14px; color: #334155; }
        
        .file-name-input input {
          margin: 0;
          padding: 6px 10px;
          border: 1px solid #CBD5E1;
          border-radius: 4px;
          font-size: 14px;
        }
        
        .file-name-input .ext { margin-left: 0; }
        
        .left-group { display: flex; align-items: center; gap: 12px; }
        
        .right-group { display: flex; align-items: center; gap: 20px; }
        
        .tab-buttons {
          display: flex;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          overflow: hidden;
        }
        
        .tab-btn {
          padding: 8px 16px;
          background: #F8FAFC;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
        }
        
        .tab-btn.active { background: #E2E8F0; color: #1E293B; }
        
        .tab-btn:not(.active):hover { background: #E2E8F0; }
        
        .add-dropdown { position: relative; }
        
        .add-btn {
          background: white;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          padding: 8px 12px;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          font-size: 2px;
        }
        
        .dropdown-caret { font-size: 10px; }
        
        .dropdown-content {
          display: none;
          position: absolute;
          background: white;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          z-index: 10;
          min-width: 160px;
          margin-top: 4px;
        }
        
        .add-dropdown:hover .dropdown-content { display: block; }
        
        .dropdown-item { padding: 10px 12px; cursor: pointer; font-size: 14px; transition: background 0.2s; }
        
        .dropdown-item:hover { background: #F1F5F9; }
        
        .rotate-buttons { display: flex; gap: 8px; }
        
        .rotate-btn {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid #CBD5E1;
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 16px;
        }
        
        .rotate-btn:hover { background: #F1F5F9; }
        
        .split-after-control { display: flex; align-items: center; gap: 8px; }
        
        .checkbox-label { display: flex; align-items: center; gap: 6px; font-size: 14px; color: #334155; }
        
        .stepper-control {
          display: flex;
          align-items: center;
          border: 1px solid #CBD5E1;
          border-radius: 4px;
          overflow: hidden;
        }
        
        .stepper-btn {
          width: 30px;
          height: 30px;
          border: none;
          background: #F8FAFC;
          cursor: pointer;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .stepper-btn:hover { background: #E2E8F0; }
        
        .stepper-value {
          padding: 0 12px;
          min-width: 30px;
          text-align: center;
          border-left: 1px solid #CBD5E1;
          border-right: 1px solid #CBD5E1;
        }
        
        .stepper-label { margin-left: 6px; font-size: 14px; color: #334155; }
        
        .finish-btn {
          background: #2563EB;
          color: white;
          border: none;
          border-radius: 6px;
          padding: 10px 20px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }
        
        .finish-btn:hover { background: #1D4ED8; }
        
        .thumbnails-grid-full {
          display: grid;
          grid-template-columns: repeat(5, 1fr); /* Exactly 5 columns per row */
          gap: 24px; /* Increased space between items to accommodate splitter */
          padding: 16px; /* Reduced padding */
          min-width: 100%; /* Ensure it takes full width if few items */
          width: max-content; /* Allow to grow horizontally when needed */
        }

        /* Add margin to create space for dividers */
        .page-card { margin-right: 0; }

        /* Remove margin from last item in each row and last item overall */
        .page-card:nth-child(5n),
        .page-card:last-child {
          margin-right: 0;
        }

        /* Thin vertical dashed line separator between pages */
        
        /* Scissors button styling */
        

        .scissors-button:hover {
          background: #BFDBFE; /* Slightly darker on hover */
          transform: translateY(-50%) scale(1.1); /* Slight scale on hover */
        }

        /* Visual indicator for split markers */
       


        .filename-tag {
          background: #FCE7F3; /* Pink background */
          color: #BE123C; /* Darker pink text */
          font-size: 12px;
          margin-top: 8px;
          font-weight: 500;
        }
        
        .page-number-centered {
          margin-top: 6px;
          font-size: 12px;
          color: #64748B;
          font-weight: 500;
          text-align: center;
          width: 100%;
        }
        
        /* Custom scrollbar for thumbnails container */
        .thumbnails-container::-webkit-scrollbar { height: 8px; }
        .thumbnails-container::-webkit-scrollbar-track { background: #E2E8F0; border-radius: 4px; }
        .thumbnails-container::-webkit-scrollbar-thumb { background: #94A3B8; border-radius: 4px; }
        .thumbnails-container::-webkit-scrollbar-thumb:hover { background: #64748B; }

    .combined-toolbar {
  position: sticky;
  top: 0;
  z-index: 9999;
}

.finish-btn {
  position: relative;
  z-index: 10000;
  pointer-events: auto;
}
  .editor-body {
  position: relative;
  z-index: 1;
}
/* FORCE toolbar to stay on top and receive clicks */
.combined-toolbar {
  position: sticky;
  top: 0;
  z-index: 99999 !important;
  pointer-events: auto !important;
}

/* make sure toolbar children are clickable */
.combined-toolbar * {
  pointer-events: auto !important;
}

/* ensure finish button is above everything */
.finish-btn {
  position: relative;
  z-index: 100000 !important;
  pointer-events: auto !important;
}

/* your cards have absolute ::after and scissors; this makes sure they don't cover toolbar */
.editor-body,
.thumbnails-container,
.thumbnails-grid-full {
  position: relative;
  z-index: 1;
}
/* DEBUG: highlight any element blocking clicks */
* { outline: 0px solid transparent; }
.combined-toolbar { outline: 3px solid red !important; }
.editor-body::before {
  content: none !important;
}
/* FORCE toolbar to stay on top and receive clicks */
.combined-toolbar {
  position: sticky;
  top: 0;
  z-index: 99999 !important;
  pointer-events: auto !important;
}

/* make sure toolbar children are clickable */
.combined-toolbar * {
  pointer-events: auto !important;
}

/* ensure finish button is above everything */
.finish-btn {
  position: relative;
  z-index: 100000 !important;
  pointer-events: auto !important;
}
  .add-btn { font-size: 14px; }
  .add-pdf-card {
  border: 2px dashed #94A3B8 !important;
  background: #F8FAFC !important;
  cursor: pointer;
  min-height: 260px; /* match your card height area */
  display: flex;
  align-items: center;
  justify-content: center;
}

.add-pdf-card:hover {
  background: #EEF2FF !important;
  border-color: #6366F1 !important;
}

.add-pdf-inner {
  text-align: center;
  padding: 16px;
}

.add-plus {
  font-size: 42px;
  font-weight: 700;
  line-height: 1;
  color: #6366F1;
  margin-bottom: 8px;
}

.add-title {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
}

.add-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #64748B;

}
/* don’t trap scrolling inside fixed-height containers */
.app-container {
  height: auto !important;
  min-height: 100vh; /* keeps layout full screen */
  overflow: visible !important;
}

.main-content {
  height: auto !important;
  overflow: visible !important;
}

.workspace {
  height: auto !important;
  overflow: visible !important;
}

.visual-editor-container {
  overflow: visible !important;
}

.editor-body {
  height: auto !important;
  overflow: visible !important;
}
/* IMPORTANT for flex layouts: allow page to grow */
.app-container,
.main-content,
.workspace,
.visual-editor-container {
  min-height: 0 !important;
}
  /* ✅ Hover buttons */
.img-wrapper { position: relative; }

.hover-actions {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 8px;
  opacity: 0;
  transform: translateY(-4px);
  transition: all 0.15s ease;
  z-index: 5;
}

.page-card:hover .hover-actions {
  opacity: 1;
  transform: translateY(0);
}

.hover-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: rgba(255,255,255,0.95);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.hover-btn:hover {
  background: #EEF2FF;
  border-color: #818CF8;
}

.hover-btn.del:hover {
  background: #FEE2E2;
  border-color: #FCA5A5;
}

/* ✅ Preview Modal */
/* ✅ CLEAN PREVIEW – NO BACKGROUND */



/* top controls floating */
.preview-topbar {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255,255,255,0.95);
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 1000000;
}


/* =========================
   BIG CLEAN PREVIEW (NO OVERLAP)
   ========================= */

/* ===== Preview Overlay (semi-transparent background) ===== */
.preview-overlay{
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);  /* ✅ semi-transparent dark overlay */
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Center modal */
.preview-modal{
  width: 100%;
  height: 100%;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* ===== Page area ===== */
.preview-image-wrap{
  width: 100%;
  height: calc(100vh - 120px);   /* space for bottom bar */
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 24px 120px;      /* ✅ keep gap from bottom bar */
  box-sizing: border-box;
}

/* ✅ Make page "half screen" big */
.preview-image{
  width: 50vw;                   /* ✅ half of screen width */
  height: 70vh;                  /* ✅ tall enough */
  object-fit: contain;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.45);
}

/* ✅ Responsive: on small screens use more space */
@media (max-width: 900px){
  .preview-image{
    width: 90vw;
    height: 80vh;
  }
}


/* bottom controls */
.preview-bottom-bar{
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255,255,255,0.96);
  border: 1px solid #E2E8F0;
  border-radius: 14px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 1000000;
  box-shadow: 0 10px 30px rgba(0,0,0,0.18);
}

/* nav buttons */
.preview-nav{
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: #fff;
  font-size: 18px;
  cursor: pointer;
}

.preview-nav:disabled{
  opacity: 0.4;
  cursor: not-allowed;
}

.preview-count{
  font-size: 14px;
  font-weight: 700;
  color: #0F172A;
  padding: 0 6px;
}

/* close button (in bar, NOT absolute) */
.preview-close{
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: #FEE2E2;
  color: #991B1B;
  font-size: 18px;
  cursor: pointer;
}

.preview-close:hover{
  background: #FECACA;
}








/* ===== NEW: BETWEEN PAGES SEPARATOR + CENTER SCISSORS ===== */

/* Make room for the between separator area */
.thumbnails-grid-full{
  column-gap: 44px; /* creates space between cards for the line + scissors */
  row-gap: 24px;
}

/* wrapper for each tile so we can place separator OUTSIDE card */
.thumb-wrap{
  position: relative;
}

/* the gap area between the current card and the next card */
.between-pages{
  position: absolute;
  top: 0;
  right: -22px;      /* half of column-gap (44 / 2) */
  width: 44px;       /* same as column-gap */
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none; /* line won't block clicks */
  z-index: 5;
}

/* thin vertical dashed line */
.between-line{
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 2px dashed #CBD5E1;
}

/* active split marker line */
.between-line.active{
  border-left-color: #EF4444;
}

/* circular scissors centered */
.between-scissors{
  pointer-events: auto;   /* button is clickable */
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid #93C5FD;
  background: #DBEAFE;
  color: #2563EB;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}

.between-scissors:hover{
  transform: scale(1.1);
  background: #BFDBFE;
}

/* active split marker button */
.between-scissors.active{
  background: #FEE2E2;
  border-color: #FCA5A5;
  color: #EF4444;
}
.page-card.selected {
  outline: 3px solid #2563EB;
  box-shadow: 0 0 0 6px rgba(37,99,235,0.15);
}
/* ================================
   EXTRACT MODE PAGE SELECTION
   ================================ */

/* normal state */
.page-card {
  cursor: pointer;
}

/* when selected in Extract */
.page-card.selected {
  outline: 4px solid #2563EB !important;
  outline-offset: 2px;
  box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25) !important;
  background: #EFF6FF !important;
  transform: scale(1.02);
  z-index: 10;
}

/* subtle click feedback */
.page-card:active {
  transform: scale(0.98);
}

/* disable split visuals in extract */
.extract-mode .between-pages,
.extract-mode .scissors-button {
  display: none !important;
}
/* ===== Download page layout (Smallpdf-like) ===== */
.download-layout{
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 18px;
  padding: 18px;
}

.download-left{
  min-width: 0;
}

.download-header{
  display:flex;
  align-items:center;
  gap:14px;
  margin-bottom: 12px;
}

.download-list{
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 14px;
}

.dl-row{
  display:flex;
  align-items:center;
  gap: 14px;
  padding: 12px;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  margin-bottom: 12px;
  background: #F8FAFC;
}

.dl-thumb-box{
  width: 56px;
  height: 56px;
  border-radius: 10px;
  border: 1px solid #E2E8F0;
  display:flex;
  align-items:center;
  justify-content:center;
  font-weight: 700;
  color:#ef4444;
  background:#fff;
}

.dl-mid{
  flex: 1;
  min-width: 0;
}

.dl-rename{
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #CBD5E1;
  border-radius: 10px;
  font-weight: 600;
  background: #fff;
}

.dl-sub{
  margin-top: 6px;
  font-size: 12px;
  color: #64748B;
}

.dl-actions{
  display:flex;
  align-items:center;
  gap: 10px;
  position: relative;
}

.dl-btn{
  background:#2563EB;
  color:#fff;
  border:none;
  padding: 10px 14px;
  border-radius: 10px;
  text-decoration:none;
  font-weight: 700;
  white-space: nowrap;
}

.dl-btn:hover{ background:#1D4ED8; }

.dl-menu-btn{
  width: 42px;
  height: 42px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: #fff;
  cursor: pointer;
}

.dl-menu{
  position: absolute;
  right: 0;
  top: 48px;
  background:#fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(0,0,0,0.15);
  overflow: hidden;
  z-index: 9999;
  min-width: 160px;
}

.dl-menu-item{
  width: 100%;
  text-align: left;
  padding: 12px 12px;
  border: none;
  background:#fff;
  cursor:pointer;
}

.dl-menu-item:hover{ background:#F1F5F9; }

.dl-menu-item.danger{
  color:#DC2626;
}

.download-right .dl-panel{
  position: sticky;
  top: 86px; /* below your sticky header */
  background:#fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 14px;
}

.dl-done{
  display:flex;
  align-items:center;
  gap: 10px;
  margin-bottom: 12px;
}

.dl-check{
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background:#DCFCE7;
  color:#16A34A;
  display:flex;
  align-items:center;
  justify-content:center;
  font-weight:900;
}

.dl-done-title{
  font-weight: 800;
  font-size: 16px;
}

.dl-done-sub{
  font-size: 12px;
  color:#64748B;
}

.dl-zip-btn{
  width: 100%;
  padding: 12px;
  border-radius: 10px;
  border: none;
  background:#2563EB;
  color:#fff;
  font-weight: 800;
  cursor:pointer;
  margin-bottom: 10px;
}

.dl-zip-btn:disabled{
  opacity: 0.5;
  cursor: not-allowed;
}

.dl-secondary{
  width: 100%;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background:#fff;
  font-weight: 700;
  cursor:pointer;
  margin-bottom: 10px;
}
/* ===== DOWNLOAD PAGE (SMALLPDF STYLE) ===== */

.download-layout{
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 18px;
  padding: 18px;
}

.download-left{
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 14px;
}

.download-list{
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dl-row{
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  background: #F8FAFC;
}

.dl-thumb-box{
  width: 56px;
  height: 56px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 12px;
  color: #2563EB;
  background: #DBEAFE;
  border: 1px solid #93C5FD;
}

.dl-mid{
  min-width: 0;
}

.dl-rename{
  width: 100%;
  border: 1px solid #CBD5E1;
  border-radius: 10px;
  padding: 8px 10px;
  font-weight: 600;
  font-size: 14px;
  outline: none;
}

.dl-rename:focus{
  border-color: #2563EB;
  box-shadow: 0 0 0 4px rgba(37,99,235,0.15);
}

.dl-sub{
  margin-top: 6px;
  font-size: 12px;
  color: #64748B;
}

.dl-actions{
  position: relative;
  display: flex;
  gap: 8px;
  align-items: center;
}

.dl-btn{
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #2563EB;
  color: #fff;
  border: none;
  text-decoration: none;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.dl-btn:hover{
  background: #1D4ED8;
}

.dl-menu-btn{
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: #fff;
  cursor: pointer;
  font-size: 16px;
}

.dl-menu-btn:hover{
  background: #F1F5F9;
}

.dl-menu{
  position: absolute;
  right: 0;
  top: 46px;
  width: 160px;
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  box-shadow: 0 14px 30px rgba(0,0,0,0.12);
  overflow: hidden;
  z-index: 50;
}

.dl-menu-item{
  width: 100%;
  padding: 10px 12px;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-weight: 600;
}

.dl-menu-item:hover{
  background: #F1F5F9;
}

.dl-menu-item.danger{
  color: #DC2626;
}

.download-right{
  position: sticky;
  top: 90px;
  align-self: start;
}

.dl-panel{
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 14px;
}

.dl-done{
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}

.dl-check{
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: #DCFCE7;
  color: #166534;
  font-weight: 900;
  border: 1px solid #86EFAC;
}

.dl-done-title{
  font-weight: 800;
}

.dl-done-sub{
  font-size: 12px;
  color: #64748B;
}

.dl-zip-btn{
  width: 100%;
  padding: 12px 14px;
  border-radius: 12px;
  background: #2563EB;
  color: #fff;
  border: none;
  font-weight: 800;
  cursor: pointer;
}

.dl-zip-btn:disabled{
  opacity: 0.5;
  cursor: not-allowed;
}

.dl-secondary{
  width: 100%;
  margin-top: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #F1F5F9;
  border: 1px solid #E2E8F0;
  font-weight: 700;
  cursor: pointer;
}

.dl-secondary:hover{
  background: #E2E8F0;
}

/* responsive */
@media (max-width: 980px){
  .download-layout{
    grid-template-columns: 1fr;
  }
  .download-right{
    position: static;
  }
/* =========================
   DOWNLOAD PAGE (Smallpdf style)
   ========================= */

.download-page {
  background: #F1F5F9;
  min-height: 100vh;
}

.download-topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: #fff;
  border-bottom: 1px solid #E2E8F0;
}

.download-title .download-h1 {
  font-size: 18px;
  font-weight: 700;
  color: #0F172A;
}

.download-title .download-sub {
  font-size: 12px;
  color: #64748B;
  margin-top: 2px;
}

.download-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 18px;
  padding: 18px;
}

/* LEFT LIST */
.download-left {
  background: transparent;
}

/* ✅ scroll enabled here */
.download-list {
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  overflow: hidden;
  max-height: calc(100vh - 90px); /* sticky header accounted */
  overflow-y: auto;
}

.download-row {
  display: grid;
  grid-template-columns: 64px 1fr auto;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-bottom: 1px solid #EEF2F7;
}

.download-row:last-child {
  border-bottom: none;
}

.download-thumb {
  width: 52px;
  height: 52px;
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 10px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 6px;
}

.thumb-badge {
  font-size: 11px;
  font-weight: 700;
  color: #DC2626;
  background: #FEE2E2;
  border: 1px solid #FCA5A5;
  padding: 2px 8px;
  border-radius: 999px;
}

.download-name {
  font-size: 14px;
  font-weight: 600;
  color: #0F172A;
  word-break: break-word;
}

.download-status {
  font-size: 12px;
  color: #16A34A;
  font-weight: 600;
  margin-top: 4px;
}

.download-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dl-btn {
  background: #fff;
  border: 1px solid #CBD5E1;
  color: #0F172A;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 10px;
  text-decoration: none;
}

.dl-btn:hover {
  background: #F1F5F9;
}

.dl-more {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid #CBD5E1;
  background: #fff;
  cursor: pointer;
}

.dl-more:hover {
  background: #F1F5F9;
}

/* RIGHT PANEL */
.download-right {
  position: sticky;
  top: 90px;
  align-self: start;
}

.download-panel {
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 16px;
}

.panel-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid #EEF2F7;
  margin-bottom: 14px;
}

.done-badge {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #DCFCE7;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.panel-title {
  font-size: 20px;
  font-weight: 800;
  color: #0F172A;
}

.panel-sub {
  font-size: 12px;
  color: #64748B;
  margin-top: 2px;
}

.panel-primary-row {
  display: grid;
  grid-template-columns: 1fr 48px;
  gap: 10px;
  margin-bottom: 10px;
}

.panel-primary {
  background: #2563EB;
  color: #fff;
  font-weight: 800;
  border-radius: 10px;
  padding: 12px 14px;
  text-decoration: none;
  text-align: center;
}

.panel-primary:hover {
  background: #1D4ED8;
}

.panel-primary.disabled {
  opacity: 0.55;
  pointer-events: none;
}

.panel-caret {
  border: none;
  background: #1D4ED8;
  color: #fff;
  border-radius: 10px;
  cursor: pointer;
}

.panel-secondary {
  width: 100%;
  background: #F1F5F9;
  border: 1px solid #E2E8F0;
  color: #0F172A;
  font-weight: 700;
  border-radius: 10px;
  padding: 12px 14px;
  cursor: pointer;
  margin-top: 8px;
}

.panel-mini-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}

.mini-btn {
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
  font-weight: 700;
}

.mini-btn:hover {
  background: #F1F5F9;
}

.mini-btn.danger {
  background: #FEF2F2;
  border-color: #FECACA;
  color: #991B1B;
}

.panel-footer {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #EEF2F7;
}

.start-over {
  width: 100%;
  border: 1px solid #E2E8F0;
  background: #fff;
  padding: 12px 14px;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 800;
}

.start-over:hover {
  background: #F8FAFC;
}

.zip-hint {
  font-size: 12px;
  color: #B45309;
  margin-top: 6px;
}
.download-layout{
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 18px;
  padding: 18px;
}

.download-left{
  height: calc(100vh - 110px);
  overflow-y: auto;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.download-list{
  padding: 14px;
}

.download-right{
  height: calc(100vh - 110px);
  position: sticky;
  top: 90px;
}
.menu-wrap { position: relative; }

.menu{
  position: absolute;
  right: 0;
  top: 44px;
  min-width: 200px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 14px 40px rgba(0,0,0,0.12);
  padding: 6px;
  z-index: 9999;
}

.menu-item{
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 10px 10px;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
  color: #0f172a;
}

.menu-item:hover{ background:#f1f5f9; }

.export-wrap{ position: relative; }
.export-menu{ left: 0; right: auto; width: 100%; }




      `}</style>
    </div>
  );
}

export default App;
