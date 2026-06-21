import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
from bs4 import BeautifulSoup

app = Flask(__name__)

# Constants
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_EXPIRY = 600  # 10 minutes

# Global Cache
_cache = {
    "data": None,
    "last_updated": 0
}

def parse_release_notes_html(date_str, base_link, entry_id, html_content):
    """
    Parses entry HTML content and splits it into individual release note items based on <h3> tags.
    """
    if not html_content:
        return []
        
    soup = BeautifulSoup(html_content, "html.parser")
    items = []
    
    current_type = "Update"
    current_elements = []
    item_index = 0
    
    # Iterate through child nodes of the soup body
    for child in soup.contents:
        # Ignore empty strings/whitespaces
        if isinstance(child, str) and not child.strip():
            continue
            
        if child.name == "h3":
            # If we already have accumulated elements, save them as a release item
            if current_elements:
                items.append(create_release_item(
                    date_str, base_link, entry_id, item_index, current_type, current_elements
                ))
                item_index += 1
                current_elements = []
            
            # Start new item group
            current_type = child.get_text().strip()
        else:
            # Accumulate paragraphs, lists, etc.
            current_elements.append(child)
            
    # Add the last item group if any
    if current_elements or current_type != "Update":
        items.append(create_release_item(
            date_str, base_link, entry_id, item_index, current_type, current_elements
        ))
        
    return items

def create_release_item(date_str, base_link, entry_id, index, category, elements):
    """
    Helper to construct a structured dictionary representing one release note update.
    """
    # Create HTML content from elements
    html_pieces = []
    for el in elements:
        if isinstance(el, str):
            html_pieces.append(el)
        else:
            html_pieces.append(str(el))
            
    content_html = "".join(html_pieces).strip()
    
    # Strip HTML for a clean text version (useful for search and tweet previews)
    temp_soup = BeautifulSoup(content_html, "html.parser")
    text_content = temp_soup.get_text().strip()
    
    # Clean up multiple whitespaces
    text_content = " ".join(text_content.split())
    
    # Generate unique ID for this specific sub-item
    safe_date_id = date_str.lower().replace(",", "").replace(" ", "_")
    item_id = f"{safe_date_id}_{index}"
    
    # Generate link with tag anchor
    item_link = f"{base_link}#{safe_date_id}"
    
    return {
        "id": item_id,
        "date": date_str,
        "type": category,
        "content": content_html,
        "text_content": text_content,
        "link": item_link
    }

def fetch_and_parse_feed():
    """
    Fetches the Atom XML feed and parses it into a structured list of updates.
    """
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        
        all_notes = []
        
        for entry in root.findall('atom:entry', namespaces):
            title_el = entry.find('atom:title', namespaces)
            id_el = entry.find('atom:id', namespaces)
            link_el = entry.find('atom:link', namespaces)
            content_el = entry.find('atom:content', namespaces)
            
            date_str = title_el.text.strip() if title_el is not None else "Unknown Date"
            entry_id = id_el.text.strip() if id_el is not None else ""
            base_link = link_el.attrib.get('href', "") if link_el is not None else ""
            html_content = content_el.text if content_el is not None else ""
            
            # Split the entry html content into multiple items (e.g. features vs issues)
            entry_items = parse_release_notes_html(date_str, base_link, entry_id, html_content)
            all_notes.extend(entry_items)
            
        return all_notes, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    global _cache
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    # Return cache if valid and no force refresh is requested
    if not force_refresh and _cache["data"] is not None and (current_time - _cache["last_updated"] < CACHE_EXPIRY):
        return jsonify({
            "status": "success",
            "source": "cache",
            "last_updated": _cache["last_updated"],
            "data": _cache["data"]
        })
        
    # Otherwise, fetch fresh data
    notes, error = fetch_and_parse_feed()
    if error:
        # Fallback to cache on error if cache exists
        if _cache["data"] is not None:
            return jsonify({
                "status": "partial_error",
                "message": f"Error fetching feed: {error}. Loaded cached version instead.",
                "source": "cache",
                "last_updated": _cache["last_updated"],
                "data": _cache["data"]
            })
        return jsonify({
            "status": "error",
            "message": f"Failed to load release notes: {error}"
        }), 500
        
    # Update cache
    _cache["data"] = notes
    _cache["last_updated"] = current_time
    
    return jsonify({
        "status": "success",
        "source": "network",
        "last_updated": current_time,
        "data": notes
    })

if __name__ == '__main__':
    app.run(debug=True, port=8000)
