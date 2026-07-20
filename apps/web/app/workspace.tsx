"use client";

import { useMemo, useState } from "react";

type Asset = {
  id: string;
  title: string;
  image: string;
  kind: "Photo" | "Video";
  state: "Ready" | "Processing";
  details: string;
  date: string;
};

const assets: Asset[] = [
  { id: "golden-hour", title: "Golden hour", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7452?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Today, 4:21 pm" },
  { id: "harbour-swim", title: "Harbour swim", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Today, 4:16 pm" },
  { id: "city-window", title: "City window", image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Today, 3:58 pm" },
  { id: "late-lunch", title: "Late lunch", image: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Processing", details: "HEIC · previewing", date: "Today, 3:42 pm" },
  { id: "coast-drive", title: "Coast drive", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=86", kind: "Video", state: "Ready", details: "4K · 00:18", date: "Yesterday" },
  { id: "blue-room", title: "Blue room", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7452?auto=format&fit=crop&w=1200&q=86&sat=-35", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Yesterday" },
  { id: "market-flowers", title: "Market flowers", image: "https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Friday" },
  { id: "shadows", title: "Shadows", image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=86", kind: "Photo", state: "Ready", details: "RAW · 24 MP", date: "Friday" }
];

const Icon = ({ name }: { name: "grid" | "search" | "upload" | "edit" | "share" | "close" | "more" | "check" }) => {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></>,
    upload: <><path d="M12 16V3"/><path d="m7 8 5-5 5 5"/><path d="M4 21h16"/></>,
    edit: <><path d="m4 20 4.2-.9L19 8.3a2.3 2.3 0 0 0-3.3-3.3L4.9 15.8 4 20Z"/><path d="m13.8 6.8 3.4 3.4"/></>,
    share: <><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.5-4.4M8.2 13.2l7.5 4.4"/></>,
    close: <><path d="m5 5 14 14M19 5 5 19"/></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/></>,
    check: <path d="m5 12 4.2 4.2L19.5 6"/>
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

export function GalleryWorkspace() {
  const [selectedIds, setSelectedIds] = useState<string[]>(["golden-hour"]);
  const [filter, setFilter] = useState<"All" | "Photos" | "Video">("All");
  const [editorOpen, setEditorOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareCreated, setShareCreated] = useState(false);
  const selected = assets.find((asset) => asset.id === selectedIds.at(-1)) ?? assets[0];
  const visibleAssets = useMemo(() => assets.filter((asset) => filter === "All" || (filter === "Photos" ? asset.kind === "Photo" : asset.kind === "Video")), [filter]);

  function toggleAsset(id: string) {
    setSelectedIds((current) => current.includes(id) ? current.filter((assetId) => assetId !== id) : [...current, id]);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#library" aria-label="Photoflow library"><span>Photo</span>flow</a>
        <nav aria-label="Primary navigation"><a className="nav-active" href="#library">Library</a><a href="#shares">Shares</a><a href="#archive">Archive</a></nav>
        <div className="topbar-actions">
          <label className="search"><Icon name="search"/><input aria-label="Search library" placeholder="Search this shoot" /></label>
          <button className="avatar" aria-label="Open account menu">MF</button>
        </div>
      </header>

      <section className="workspace" id="library">
        <div className="collection-heading">
          <div><p className="breadcrumb">Library <span>/</span> Winter weekend</p><h1>Winter weekend</h1><p className="collection-note">28 originals · 18 ready to share</p></div>
          <button className="button primary"><Icon name="upload"/> Add media</button>
        </div>

        <div className="toolbar">
          <div className="filters" aria-label="Media filters">{(["All", "Photos", "Video"] as const).map((label) => <button className={filter === label ? "filter active" : "filter"} key={label} onClick={() => setFilter(label)}>{label}{label === "All" && <span>{assets.length}</span>}</button>)}</div>
          <button className="icon-button" aria-label="More library options"><Icon name="more"/></button>
        </div>

        <div className="content-layout">
          <div className="gallery" aria-label="Winter weekend media gallery">
            {visibleAssets.map((asset) => {
              const isSelected = selectedIds.includes(asset.id);
              return <article className={isSelected ? "media-tile selected" : "media-tile"} key={asset.id}>
                <button className="media-select" onClick={() => toggleAsset(asset.id)} aria-label={`${isSelected ? "Deselect" : "Select"} ${asset.title}`} aria-pressed={isSelected}>
                  <img src={asset.image} alt="" />
                  <span className="selection-mark"><Icon name="check"/></span>
                  {asset.kind === "Video" && <span className="video-mark">00:18</span>}
                </button>
                <div className="tile-caption"><span>{asset.title}</span><span className={asset.state === "Ready" ? "state ready" : "state processing"}><i/>{asset.state}</span></div>
              </article>;
            })}
          </div>

          <aside className="inspector" aria-label="Selected media details">
            <div className="inspector-preview"><img src={selected.image} alt={selected.title}/><span className="preview-count">{selectedIds.length} selected</span></div>
            <div className="inspector-body">
              <div className="inspector-title"><div><p className="eyebrow">Selected version</p><h2>{selected.title}</h2></div><button className="icon-button" aria-label="More selected media options"><Icon name="more"/></button></div>
              <p className="details">{selected.details} <span>·</span> {selected.date}</p>
              <div className="ready-row"><span className="state ready"><i/>Ready to share</span><span>Instagram feed</span></div>
              <div className="action-stack">
                <button className="button primary" onClick={() => setShareOpen(true)}><Icon name="share"/> Share {selectedIds.length > 1 ? `${selectedIds.length} items` : "version"}</button>
                <button className="button secondary" onClick={() => setEditorOpen(true)}><Icon name="edit"/> Make an edit</button>
              </div>
              <div className="preservation-note"><strong>Original protected</strong><p>Edits create a new version. Your source file stays untouched.</p></div>
            </div>
          </aside>
        </div>
      </section>

      {editorOpen && <section className="side-panel" aria-label="Edit selected media" role="dialog" aria-modal="true"><div className="panel-head"><div><p className="eyebrow">New edit</p><h2>{selected.title}</h2></div><button className="icon-button" onClick={() => setEditorOpen(false)} aria-label="Close editor"><Icon name="close"/></button></div><div className="edit-preview"><img src={selected.image} alt=""/><div className="crop-frame"/></div><div className="edit-controls"><label>Crop for<select defaultValue="4:5"><option>Original</option><option>4:5 — Instagram feed</option><option>9:16 — Story</option><option>1:1 — Square</option></select></label><label>Brightness<input type="range" min="-30" max="30" defaultValue="0" /></label><label>Warmth<input type="range" min="-30" max="30" defaultValue="4" /></label></div><footer className="panel-footer"><button className="button secondary" onClick={() => setEditorOpen(false)}>Cancel</button><button className="button primary" onClick={() => setEditorOpen(false)}>Save new version</button></footer></section>}

      {shareOpen && <section className="side-panel share-panel" aria-label="Share selected media" role="dialog" aria-modal="true"><div className="panel-head"><div><p className="eyebrow">Create a share</p><h2>{selectedIds.length} selected {selectedIds.length === 1 ? "version" : "versions"}</h2></div><button className="icon-button" onClick={() => { setShareOpen(false); setShareCreated(false); }} aria-label="Close sharing panel"><Icon name="close"/></button></div>{shareCreated ? <div className="share-success"><div className="success-orb"><Icon name="check"/></div><h3>Share link is ready</h3><p>Anyone with this link can preview and download the selected versions until Sunday.</p><div className="link-field"><span>photos.michaelfeng.me/s/winter-weekend</span><button onClick={() => navigator.clipboard?.writeText("https://photos.michaelfeng.me/s/winter-weekend")}>Copy</button></div></div> : <div className="share-form"><div className="share-summary">{selectedIds.slice(0, 3).map((id) => <img key={id} src={assets.find((asset) => asset.id === id)?.image} alt=""/>)}<span>{selectedIds.length} approved versions</span></div><label>Who is this for?<input placeholder="e.g. Alex for their carousel" /></label><label>Access<select defaultValue="download"><option value="download">Preview and download</option><option>Preview only</option><option>Can make edits</option></select></label><label>Expires<select defaultValue="sunday"><option value="sunday">This Sunday</option><option>In 7 days</option><option>Never</option></select></label><p className="share-hint">You can revoke this link anytime from Shares.</p><button className="button primary wide" onClick={() => setShareCreated(true)}>Create private link</button></div>}</section>}
    </main>
  );
}
