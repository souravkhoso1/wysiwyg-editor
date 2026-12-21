var showingSourceCode = false;
var isInEditMode = true;
var isMarkdownMode = false;
var editor = document.getElementById('editor');
var savedRange = null;
var currentForeColor = null;
var STORAGE_KEY = 'richtext-online-content';
var saveTimer = null;
var HISTORY_KEY = 'richtext-online-history';
var HISTORY_MAX = 8;
var HISTORY_INTERVAL_MS = 2 * 60 * 1000;
var historyTimer = null;
var lastSnapshotContent = null;
var EMBED = window.rtEmbed || { embedded: false, host: '', parentOrigin: '' };

// UI strings used from JavaScript. Keep this block strict JSON: tools/build_i18n.py reads it, and each
// translated page overrides these via window.RT_I18N (generated from i18n/<lang>.json).
/* i18n:defaults:start */
var RT_DEFAULTS = {
	"account": "Account",
	"myDocuments": "My Documents",
	"signOut": "Sign out",
	"signInFailed": "Sign-in failed: {msg}",
	"untitledDocument": "Untitled document",
	"saveFailed": "Failed to save document.",
	"loadDocsFailed": "Could not load documents: {msg}",
	"open": "Open",
	"deleteConfirm": "Delete this document? This cannot be undone.",
	"loadingShared": "Loading shared document…",
	"sharedLoadFailed": "Could not load the shared document.",
	"justNow": "Just now",
	"emptyDocument": "(empty document)",
	"restore": "Restore",
	"copied": "Copied!",
	"libLoadFailed": "Could not load part of the editor needed for this. Check your connection and try again.",
	"gistTokenRequired": "Please enter a GitHub personal access token.",
	"creating": "Creating…",
	"createGist": "Create Gist",
	"gistCreated": "Gist created! URL updated above — copy and share it.",
	"gistApiError": "GitHub API error ({status})",
	"gistFailed": "Failed to create Gist.",
	"unsupportedVideo": "Unsupported URL — paste a YouTube or Vimeo link.",
	"imageLoadFailed": "Could not load image — please check the URL.",
	"counter": "Words: {words} | Characters: {chars}",
	"darkMode": "Dark Mode",
	"lightMode": "Light Mode",
	"fullscreen": "Fullscreen",
	"exitFullscreen": "Exit Fullscreen",
	"noMatches": "No matches",
	"matchOf": "{current} of {total}",
	"allReplaced": "All replaced",
	"editingOn": "Editing",
	"editingOff": "Read-only",
	"signInUnavailable": "Sign-in is unavailable: Google services could not be loaded. Check your connection or content blocker and try again.",
	"close": "Close",
	"clipboardBlocked": "Your browser blocked clipboard access. Use Ctrl/Cmd+C, X or V instead.",
	"exportFailed": "Could not create the file. Please try again.",
	"savedLocal": "Saved in this browser",
	"savedCloud": "Saved to your account",
	"cloudDirty": "Changes not saved to your account yet",
	"cloudHint": "You're signed in. Use the cloud button in the toolbar to save this document to your account and open it on any device.",
	"saveLocalFailed": "Couldn't save in this browser: storage is full. Export or copy your work.",
	"otherTabChanged": "This document was changed in another tab. Your version here is kept in Version history.",
	"loadOtherTab": "Load the other version",
	"keepMine": "Keep this version",
	"cloudTooLarge": "This document is too large to save to your account (limit about 1 MB). Remove or shrink large images and try again.",
	"consentText": "We use Google Analytics to see how the editor is used. If you accept, it may store cookies on your device. If you decline, only anonymous pings without cookies are sent. Your documents are never sent.",
	"consentAccept": "Accept",
	"consentDecline": "Decline",
	"consentPolicy": "Privacy policy",
	"exportAllDocs": "Export all my documents",
	"deleteAccountItem": "Delete my account and documents",
	"noDocsToExport": "You have no saved documents to export.",
	"exportDocsFailed": "Could not export your documents: {msg}",
	"accountDeleted": "Your account and saved documents were deleted.",
	"deleteAccountFailed": "Could not delete your account: {msg}",
	"deleteCancelled": "Deletion cancelled: sign-in confirmation was not completed. Nothing was deleted.",
	"deletePartial": "Your documents were deleted, but removing your sign-in record failed: {msg}. Please email support@richtext.online.",
	"popImageWidth": "Image width",
	"popAlignLeft": "Align left",
	"popAlignCenter": "Center",
	"popAlignRight": "Align right",
	"popAltText": "Alt text: describe the image",
	"popRemoveImage": "Remove image",
	"popOpenLink": "Open link",
	"popLinkUrl": "Link address",
	"popRemoveLink": "Remove link",
	"popApply": "Apply",
	"shortHeading": "Short link (read-only copy)",
	"shortSignIn": "Sign in to create a short link",
	"shortCreate": "Create short link",
	"shortTooBig": "This document is too large for a short link (limit about 200 KB). Use the long link or a Gist.",
	"shortFailed": "Could not create the short link: {msg}",
	"shortStop": "Stop sharing",
	"shortYours": "Your short links",
	"shortCopy": "Copy link",
	"popFloatLeft": "Image on the left, text wraps around it",
	"popFloatRight": "Image on the right, text wraps around it",
	"popResize": "Drag to resize",
	"docsTitle": "Documents on this device",
	"docsSaveCurrent": "Save the current document",
	"docsNote": "Copies are stored in this browser only. Clearing site data removes them. Sign in to keep documents in your account.",
	"docsNone": "No saved documents yet.",
	"docsOpen": "Open",
	"docsDelete": "Delete",
	"docsTemplates": "Start from a template",
	"docsFull": "Could not save: this browser's storage is full.",
	"tplBlank": "Blank",
	"tplBlog": "Blog post",
	"tplMeeting": "Meeting notes",
	"tplReport": "Report",
	"tplBlogBody": "<h1>Post title</h1><p><em>Author · Date</em></p><h2>Introduction</h2><p>Say what this post is about in one or two sentences.</p><h2>Main points</h2><p>Explain your first point here.</p><h2>Conclusion</h2><p>Sum up and say what to do next.</p>",
	"tplMeetingBody": "<h1>Meeting notes</h1><p><strong>Date:</strong> <br><strong>Attendees:</strong> </p><h2>Agenda</h2><ul><li>Topic</li></ul><h2>Notes</h2><p></p><h2>Action items</h2><ul><li>Who: what, by when</li></ul>",
	"tplReportBody": "<h1>Report title</h1><p><em>Prepared by · Date</em></p><h2>Summary</h2><p>The key findings in a few sentences.</p><h2>Background</h2><p></p><h2>Findings</h2><p></p><h2>Recommendations</h2><ul><li>First recommendation</li></ul>"
};
/* i18n:defaults:end */

function rtT(key, vars) {
	var overrides = window.RT_I18N || {};
	var str = overrides[key] !== undefined ? overrides[key] : RT_DEFAULTS[key];
	return str.replace(/\{(\w+)\}/g, function(m, name) { return vars && vars[name] !== undefined ? vars[name] : m; });
}

// Writes the draft to localStorage. Returns false (and tells the user) when the browser refuses.
var pauseAutosave = false;
function saveLocal() {
	if (EMBED.embedded || pauseAutosave) return true;
	try {
		localStorage.setItem(STORAGE_KEY, editor.innerHTML);
		return true;
	} catch (e) {
		setSaveStatus('failed');
		return false;
	}
}

// URL length above which we warn and suggest GitHub Gist
var URL_SHARE_THRESHOLD = 2000;

// ── Usage metrics ────────────────────────────────────────────────────────────

function trackEvent(name, params) {
	if (typeof gtag === 'function') gtag('event', name, params || {});
}

// Language switches: menu, footer list and the suggestion banner all link to /<lang>/.
// A beacon survives the page navigation that follows the click.
document.addEventListener('click', function(e) {
	var a = e.target.closest && e.target.closest('a[hreflang]');
	if (!a || (a.getAttribute('href') || '').charAt(0) !== '/') return;
	var from = document.documentElement.lang || 'en';
	var to = a.getAttribute('hreflang');
	if (to === from) return;
	var source = a.closest('#lang-switcher') ? 'menu' : a.closest('#lang-suggestion') ? 'suggestion' : 'footer';
	trackEvent('language_switch', { from_language: from, to_language: to, source: source, transport_type: 'beacon' });
});

// ── Analytics consent (Consent Mode v2; defaults are set in the page head) ───

function setConsent(granted) {
	try { localStorage.setItem(window.rtConsentKey, granted ? 'granted' : 'denied'); } catch (e) {}
	window.rtConsent = granted ? 'granted' : 'denied';
	if (typeof gtag === 'function') gtag('consent', 'update', { analytics_storage: granted ? 'granted' : 'denied' });
	var bar = document.getElementById('consent-banner');
	if (bar) bar.remove();
}

function showConsentBanner() {
	if (EMBED.embedded || document.getElementById('consent-banner')) return;
	var bar = document.createElement('div');
	bar.id = 'consent-banner';
	bar.setAttribute('role', 'region');
	bar.setAttribute('aria-label', rtT('consentPolicy'));
	var text = document.createElement('p');
	text.className = 'mb-2 small';
	text.textContent = rtT('consentText') + ' ';
	var link = document.createElement('a');
	link.href = '/privacy/';
	link.hreflang = 'en';
	link.lang = 'en';
	link.textContent = rtT('consentPolicy');
	text.appendChild(link);
	var row = document.createElement('div');
	row.className = 'd-flex gap-2 flex-wrap';
	// Same look for both choices so neither is nudged.
	[['consentAccept', true], ['consentDecline', false]].forEach(function(c) {
		var b = document.createElement('button');
		b.type = 'button';
		b.className = 'btn btn-sm btn-primary px-3';
		b.textContent = rtT(c[0]);
		b.addEventListener('click', function() { setConsent(c[1]); });
		row.appendChild(b);
	});
	bar.appendChild(text);
	bar.appendChild(row);
	document.body.appendChild(bar);
}

// Ask once, unless the visitor opted out of tracking entirely or already chose.
if (!EMBED.embedded && !window.rtNoTrack && !window.rtConsent) showConsentBanner();

// Sign-in funnel: the first cloud save a browser ever makes (compare with `login`).
function trackFirstCloudSave() {
	try {
		if (localStorage.getItem('richtext-online-first-cloud-save')) return;
		localStorage.setItem('richtext-online-first-cloud-save', '1');
	} catch (e) { return; }
	trackEvent('first_cloud_save');
}

// ── HTML sanitising ──────────────────────────────────────────────────────────
// DOMPurify drops <iframe> by default, which erased saved YouTube/Vimeo embeds. Allow iframes, then keep
// only those that point at the two embed URLs insertVideo() can create.

var VIDEO_SRC_RE = /^https:\/\/(www\.youtube\.com\/embed\/[A-Za-z0-9_-]{11}|player\.vimeo\.com\/video\/\d+)$/;

function sanitizeHtml(html) {
	var frag = DOMPurify.sanitize(html, {
		ADD_TAGS: ['iframe'],
		ADD_ATTR: ['allowfullscreen', 'frameborder', 'loading', 'contenteditable'],
		RETURN_DOM_FRAGMENT: true
	});
	frag.querySelectorAll('iframe').forEach(function(f) {
		if (!VIDEO_SRC_RE.test(f.getAttribute('src') || '')) f.remove();
	});
	var box = document.createElement('div');
	box.appendChild(frag);
	return box.innerHTML;
}

// ── Auth and cloud persistence (Firebase, loaded on demand) ──────────────────
// The Firebase SDK is about 150 KB, so it only loads when someone signs in, hovers the sign-in button,
// or was signed in on a previous visit. If it can't load (content blockers, restricted networks) the
// editor keeps working and only sign-in is unavailable.

var currentUser = null;
var currentCloudDocId = null;
var currentCloudTitle = null;

var FIREBASE_BASE = 'https://www.gstatic.com/firebasejs/10.13.2/';
var FIREBASE_APP = { file: 'firebase-app-compat.js', integrity: 'sha384-+65NgAKqXr1Nb7sBmV6O09pL8ASqZsi29OE718meKinGAWaa70VE5V6LNjXVBjIA' };
var FIREBASE_MORE = [
	{ file: 'firebase-auth-compat.js', integrity: 'sha384-I1LYojsZ5RM1cOda44Z2h42Qa6YfsQ1XkXxREnhp4ueYBR/4d1pG1K+NZM537Vsj' },
	{ file: 'firebase-firestore-compat.js', integrity: 'sha384-YHSscHG455M7b+d6r5ibTMznxrZxV272bMjXT9ndTgmx05fLR7HsdmcVklhpBSyt' }
];
var FIREBASE_CONFIG = {
	apiKey: 'AIzaSyBsEkDEf1qqDVlQUpsUc5qG_SbPuNPiTQI',
	authDomain: 'richtext-online.firebaseapp.com',
	projectId: 'richtext-online',
	storageBucket: 'richtext-online.firebasestorage.app',
	messagingSenderId: '483792477186',
	appId: '1:483792477186:web:40083f00456bc496e75b1b'
};
var AUTH_HINT_KEY = 'richtext-online-signed-in';
var firebaseLoading = null;

function loadScriptOnce(item) {
	return new Promise(function(resolve, reject) {
		var el = document.createElement('script');
		el.src = FIREBASE_BASE + item.file;
		el.integrity = item.integrity;
		el.crossOrigin = 'anonymous';
		el.onload = resolve;
		el.onerror = function() { reject(new Error('Could not load ' + item.file)); };
		document.head.appendChild(el);
	});
}

function loadFirebase() {
	if (EMBED.embedded) return Promise.reject(new Error('Firebase is not available in embed mode'));
	if (firebaseLoading) return firebaseLoading;
	firebaseLoading = loadScriptOnce(FIREBASE_APP)
		.then(function() { return Promise.all(FIREBASE_MORE.map(loadScriptOnce)); })
		.then(function() {
			if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
			firebase.auth().onAuthStateChanged(function(user) {
				currentUser = user;
				try {
					if (user) localStorage.setItem(AUTH_HINT_KEY, '1');
					else localStorage.removeItem(AUTH_HINT_KEY);
				} catch (e) {}
				if (!user) {
					currentCloudDocId = null;
					currentCloudTitle = null;
				}
				updateAccountUI(user);
				updateCloudButtons();
			});
		})
		.catch(function(e) {
			firebaseLoading = null;
			throw e;
		});
	return firebaseLoading;
}

function prefetchFirebase() {
	loadFirebase().catch(function() {});
}

function getDb() {
	return firebase.firestore();
}

function signInWithGoogle() {
	loadFirebase()
		.then(function() {
			return firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
		})
		.then(function() {
			trackEvent('login', { method: 'Google' });
			showCloudHint();
		})
		.catch(function(e) {
			if (!e || !e.code) {
				alert(rtT('signInUnavailable'));
			} else if (e.code !== 'auth/cancelled-popup-request' && e.code !== 'auth/popup-closed-by-user') {
				alert(rtT('signInFailed', { msg: e.message }));
			}
		});
}

function signOutUser() {
	firebase.auth().signOut().then(function() { trackEvent('logout'); });
}

// ── Account data controls: export everything, delete everything ──────────────

function exportAllDocuments() {
	if (!currentUser) return;
	trackEvent('account_export');
	getDb().collection('documents').where('ownerId', '==', currentUser.uid).get()
		.then(function(snap) {
			if (snap.empty) { showToast(rtT('noDocsToExport')); return; }
			function iso(ts) { return ts && ts.toDate ? ts.toDate().toISOString() : null; }
			var data = {
				exportedAt: new Date().toISOString(),
				account: { email: currentUser.email || null },
				documents: snap.docs.map(function(d) {
					var v = d.data();
					return { id: d.id, title: v.title || '', content: v.content || '', createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt) };
				})
			};
			var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
			var a = document.createElement('a');
			a.href = URL.createObjectURL(blob);
			a.download = 'richtext-online-documents.json';
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(function() { URL.revokeObjectURL(a.href); }, 1000);
		})
		.catch(function(e) { showToast(rtT('exportDocsFailed', { msg: (e && e.message) || '' })); });
}

function openDeleteAccountModal() {
	if (!currentUser) return;
	document.getElementById('delete-account-error').style.display = 'none';
	document.getElementById('btn-confirm-delete-account').disabled = false;
	new bootstrap.Modal(document.getElementById('deleteAccountModal')).show();
}

// Order matters: confirm identity first (needs this click), then documents, then the sign-in record.
async function deleteAccountAndDocuments() {
	var user = currentUser;
	if (!user) return;
	var btn = document.getElementById('btn-confirm-delete-account');
	var errorEl = document.getElementById('delete-account-error');
	errorEl.style.display = 'none';
	btn.disabled = true;
	function fail(text) { errorEl.textContent = text; errorEl.style.display = ''; btn.disabled = false; }
	try {
		await user.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
	} catch (e) {
		fail(rtT('deleteCancelled'));
		return;
	}
	var docsGone = false;
	try {
		var db = getDb();
		var snap = await db.collection('documents').where('ownerId', '==', user.uid).get();
		for (var i = 0; i < snap.docs.length; i += 400) {
			var batch = db.batch();
			snap.docs.slice(i, i + 400).forEach(function(d) { batch.delete(d.ref); });
			await batch.commit();
		}
		var shares = await db.collection('shares').where('ownerId', '==', user.uid).get();
		for (var q = 0; q < shares.docs.length; q += 400) {
			var sb = db.batch();
			shares.docs.slice(q, q + 400).forEach(function(d) { sb.delete(d.ref); });
			await sb.commit();
		}
		docsGone = true;
		await user.delete();
	} catch (e) {
		fail(rtT(docsGone ? 'deletePartial' : 'deleteAccountFailed', { msg: (e && e.message) || '' }));
		return;
	}
	trackEvent('account_delete');
	currentCloudDocId = null;
	currentCloudTitle = null;
	try {
		localStorage.removeItem(AUTH_HINT_KEY);
		localStorage.removeItem('richtext-online-first-cloud-save');
	} catch (e) {}
	setSaveStatus(editor.textContent.trim() ? 'local' : '');
	var modal = bootstrap.Modal.getInstance(document.getElementById('deleteAccountModal'));
	if (modal) modal.hide();
	showToast(rtT('accountDeleted'));
}

(function warmUpSignIn() {
	if (EMBED.embedded) return;
	var btn = document.getElementById('btn-signin');
	['pointerenter', 'pointerdown', 'focus', 'touchstart'].forEach(function(type) {
		if (btn) btn.addEventListener(type, prefetchFirebase, { once: true, passive: true });
	});
	try {
		if (localStorage.getItem(AUTH_HINT_KEY) === '1') prefetchFirebase();
	} catch (e) {}
})();

function updateAccountUI(user) {
	var signInBtn = document.getElementById('btn-signin');
	var widget = document.getElementById('account-widget');
	var btn = document.getElementById('btn-account');
	var menu = document.getElementById('account-menu');
	if (!signInBtn || !widget || !btn || !menu) return;
	menu.innerHTML = '';
	if (user) {
		signInBtn.classList.add('d-none');
		widget.classList.remove('d-none');
		document.documentElement.classList.remove('rt-signed-in');

		btn.innerHTML = '';
		if (user.photoURL) {
			var img = document.createElement('img');
			img.src = user.photoURL;
			img.alt = '';
			img.style.width = '20px';
			img.style.height = '20px';
			img.style.borderRadius = '50%';
			img.style.objectFit = 'cover';
			btn.appendChild(img);
		} else {
			btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-circle-user"></use></svg>';
		}
		btn.title = user.displayName || user.email || rtT('account');

		var emailItem = document.createElement('li');
		var emailText = document.createElement('span');
		emailText.className = 'dropdown-item-text small text-muted';
		emailText.textContent = user.email || '';
		emailItem.appendChild(emailText);

		var docsItem = document.createElement('li');
		var docsBtn = document.createElement('button');
		docsBtn.className = 'dropdown-item';
		docsBtn.textContent = rtT('myDocuments');
		docsBtn.onclick = openDocumentsModal;
		docsItem.appendChild(docsBtn);

		var exportItem = document.createElement('li');
		var exportBtn = document.createElement('button');
		exportBtn.className = 'dropdown-item';
		exportBtn.textContent = rtT('exportAllDocs');
		exportBtn.onclick = exportAllDocuments;
		exportItem.appendChild(exportBtn);

		var dividerItem = document.createElement('li');
		dividerItem.innerHTML = '<hr class="dropdown-divider">';

		var deleteItem = document.createElement('li');
		var deleteBtn = document.createElement('button');
		deleteBtn.className = 'dropdown-item text-danger';
		deleteBtn.textContent = rtT('deleteAccountItem');
		deleteBtn.onclick = openDeleteAccountModal;
		deleteItem.appendChild(deleteBtn);

		var signOutItem = document.createElement('li');
		var signOutBtn = document.createElement('button');
		signOutBtn.className = 'dropdown-item';
		signOutBtn.textContent = rtT('signOut');
		signOutBtn.onclick = signOutUser;
		signOutItem.appendChild(signOutBtn);

		menu.appendChild(emailItem);
		menu.appendChild(docsItem);
		menu.appendChild(exportItem);
		menu.appendChild(dividerItem);
		menu.appendChild(signOutItem);
		menu.appendChild(deleteItem);
	} else {
		signInBtn.classList.remove('d-none');
		widget.classList.add('d-none');
		document.documentElement.classList.remove('rt-signed-in');
	}
}

function updateCloudButtons() {
	var btn = document.getElementById('btn-cloud-save');
	if (btn) btn.disabled = editor.textContent.trim() === '' || !currentUser;
}

function deriveDefaultTitle() {
	var heading = editor.querySelector('h1, h2, h3');
	var text = (heading ? heading.textContent : editor.textContent).trim().replace(/\s+/g, ' ');
	return text.slice(0, 60) || rtT('untitledDocument');
}

function openCloudSaveModal() {
	if (!currentUser) { signInWithGoogle(); return; }
	if (!editor.textContent.trim()) return;
	document.getElementById('cloud-save-title').value = currentCloudTitle || deriveDefaultTitle();
	document.getElementById('cloud-save-as-new').style.display = currentCloudDocId ? '' : 'none';
	document.getElementById('cloud-save-error').style.display = 'none';
	new bootstrap.Modal(document.getElementById('cloudSaveModal')).show();
}

// Firestore documents are limited to 1 MiB; leave headroom for the other fields.
var CLOUD_MAX_BYTES = 950000;

async function saveToCloud(asNew) {
	if (!currentUser) return;
	var title = document.getElementById('cloud-save-title').value.trim() || rtT('untitledDocument');
	var errorEl = document.getElementById('cloud-save-error');
	var btn = document.getElementById('btn-confirm-cloud-save');
	errorEl.style.display = 'none';
	btn.disabled = true;
	try {
		var db = getDb();
		var size = new Blob([editor.innerHTML]).size;
		if (size > CLOUD_MAX_BYTES) throw new Error(rtT('cloudTooLarge'));
		var payload = {
			ownerId: currentUser.uid,
			ownerEmail: currentUser.email || null,
			title: title,
			content: editor.innerHTML,
			updatedAt: firebase.firestore.FieldValue.serverTimestamp()
		};
		if (currentCloudDocId && !asNew) {
			await db.collection('documents').doc(currentCloudDocId).set(payload, { merge: true });
		} else {
			payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
			var ref = await db.collection('documents').add(payload);
			currentCloudDocId = ref.id;
		}
		currentCloudTitle = title;
		trackEvent('document_save_cloud', { method: asNew ? 'new_copy' : 'save' });
		trackFirstCloudSave();
		setSaveStatus('cloud');
		var modalEl = document.getElementById('cloudSaveModal');
		var modal = bootstrap.Modal.getInstance(modalEl);
		if (modal) modal.hide();
	} catch (e) {
		errorEl.textContent = e.message || rtT('saveFailed');
		errorEl.style.display = '';
	} finally {
		btn.disabled = false;
	}
}

function openDocumentsModal() {
	if (!currentUser) return;
	var listEl = document.getElementById('cloud-docs-list');
	var emptyEl = document.getElementById('cloud-docs-empty');
	var loadingEl = document.getElementById('cloud-docs-loading');
	listEl.innerHTML = '';
	emptyEl.style.display = 'none';
	loadingEl.style.display = '';
	new bootstrap.Modal(document.getElementById('documentsModal')).show();
	getDb().collection('documents')
		.where('ownerId', '==', currentUser.uid)
		.orderBy('updatedAt', 'desc')
		.get()
		.then(function(snapshot) {
			loadingEl.style.display = 'none';
			if (snapshot.empty) {
				emptyEl.style.display = '';
				return;
			}
			snapshot.forEach(function(doc) {
				renderCloudDocRow(doc.id, doc.data());
			});
		})
		.catch(function(e) {
			loadingEl.style.display = 'none';
			emptyEl.textContent = rtT('loadDocsFailed', { msg: e.message });
			emptyEl.style.display = '';
		});
}

function renderCloudDocRow(docId, data) {
	var listEl = document.getElementById('cloud-docs-list');
	var item = document.createElement('div');
	item.className = 'list-group-item d-flex justify-content-between align-items-center gap-2';

	var info = document.createElement('div');
	info.className = 'flex-grow-1 overflow-hidden';
	var titleEl = document.createElement('div');
	titleEl.className = 'fw-semibold small text-truncate';
	titleEl.textContent = data.title || rtT('untitledDocument');
	var timeEl = document.createElement('div');
	timeEl.className = 'text-muted small';
	timeEl.textContent = data.updatedAt ? relativeTime(data.updatedAt.toMillis()) : '';
	info.appendChild(titleEl);
	info.appendChild(timeEl);

	var actions = document.createElement('div');
	actions.className = 'd-flex gap-1 flex-shrink-0';
	var openBtn = document.createElement('button');
	openBtn.className = 'btn btn-sm btn-outline-primary';
	openBtn.textContent = rtT('open');
	openBtn.onclick = function() { loadCloudDocument(docId, data.title); };
	var delBtn = document.createElement('button');
	delBtn.className = 'btn btn-sm btn-outline-danger';
	delBtn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';
	delBtn.onclick = function() { deleteCloudDocument(docId, item); };
	actions.appendChild(openBtn);
	actions.appendChild(delBtn);

	item.appendChild(info);
	item.appendChild(actions);
	listEl.appendChild(item);
}

function loadCloudDocument(docId, title) {
	getDb().collection('documents').doc(docId).get().then(function(doc) {
		if (!doc.exists) return;
		var data = doc.data();
		editor.innerHTML = sanitizeHtml(data.content || '');
		currentCloudDocId = docId;
		currentCloudTitle = data.title || title;
		dismissSharedBanner();
		history.replaceState(null, '', location.pathname);
		saveLocal();
		updateCounter();
		updateEditorActions();
		trackEvent('document_load_cloud');
		setSaveStatus('cloud');
		var modalEl = document.getElementById('documentsModal');
		var modal = bootstrap.Modal.getInstance(modalEl);
		if (modal) modal.hide();
	});
}

function deleteCloudDocument(docId, rowEl) {
	if (!confirm(rtT('deleteConfirm'))) return;
	getDb().collection('documents').doc(docId).delete().then(function() {
		if (rowEl && rowEl.parentNode) rowEl.parentNode.removeChild(rowEl);
		if (currentCloudDocId === docId) currentCloudDocId = null;
		trackEvent('document_delete_cloud');
		var listEl = document.getElementById('cloud-docs-list');
		if (listEl && !listEl.children.length) {
			document.getElementById('cloud-docs-empty').style.display = '';
		}
	});
}

// ── Embed mode ───────────────────────────────────────────────────────────────
// Content comes only from the host page (embed.js). Never read or write the visitor's own
// richtext.online localStorage here, or a host site could see their saved drafts.

var embedChangeTimer = null;

function postToParent(msg) {
	if (!EMBED.parentOrigin || window.parent === window) return;
	msg.rt = 1;
	window.parent.postMessage(msg, EMBED.parentOrigin);
}

function notifyParentOfChange() {
	clearTimeout(embedChangeTimer);
	embedChangeTimer = setTimeout(function() {
		postToParent({ type: 'change', html: editor.innerHTML });
	}, 300);
}

function initEmbedMode() {
	editor.innerHTML = '';
	editor.style.visibility = 'visible';
	window.addEventListener('message', function(e) {
		if (e.source !== window.parent || e.origin !== EMBED.parentOrigin) return;
		var d = e.data;
		if (!d || d.rt !== 1) return;
		if (d.type === 'setHTML') {
			editor.innerHTML = sanitizeHtml(String(d.html || ''));
			updateCounter();
			updateEditorActions();
		} else if (d.type === 'getHTML') {
			postToParent({ type: 'html', id: d.id, html: editor.innerHTML });
		}
	});
	trackEvent('embed_loaded');
	postToParent({ type: 'ready' });
}

// Libraries needed only for some actions are loaded on demand (pinned, with SRI).
var LAZY_LIBS = {
	lz: { global: 'LZString', src: 'https://cdn.jsdelivr.net/npm/lz-string@1.5.0/libs/lz-string.min.js', integrity: 'sha384-0d+Gr7vM4Drod8E3hXKgciWJSWbjD/opKLLygI9ktiWbuvlDwQLzU46wJ9s5gsp7' },
	marked: { global: 'marked', src: 'https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js', integrity: 'sha384-948ahk4ZmxYVYOc+rxN1H2gM1EJ2Duhp7uHtZ4WSLkV4Vtx5MUqnV+l7u9B+jFv+' }
};
var lazyLoading = {};
function loadLib(name) {
	var lib = LAZY_LIBS[name];
	if (window[lib.global]) return Promise.resolve();
	if (lazyLoading[name]) return lazyLoading[name];
	lazyLoading[name] = new Promise(function(resolve, reject) {
		var el = document.createElement('script');
		el.src = lib.src;
		el.integrity = lib.integrity;
		el.crossOrigin = 'anonymous';
		el.onload = resolve;
		el.onerror = function() { lazyLoading[name] = null; reject(new Error('Could not load ' + name)); };
		document.head.appendChild(el);
	});
	return lazyLoading[name];
}

(function initContent() {
	if (EMBED.embedded) {
		initEmbedMode();
		updateCounter();
		updateEditorActions();
		return;
	}
	var params = new URLSearchParams(window.location.search);
	var gistId = params.get('gist');
	var shortId = params.get('s');
	var hash = window.location.hash;
	if (shortId && /^[A-Za-z0-9]{10,32}$/.test(shortId)) {
		restoreFromShortLink(shortId);
	} else if (gistId) {
		restoreFromGist(gistId);
	} else if (hash && hash.startsWith('#v1:')) {
		restoreFromHash(hash.slice(4)).then(function() {
			updateCounter();
			updateEditorActions();
		});
		return;
	} else {
		restoreFromStorage();
	}
	updateCounter();
	updateEditorActions();
})();

function restoreFromStorage() {
	try {
		var saved = localStorage.getItem(STORAGE_KEY);
		if (saved) {
			editor.innerHTML = saved;
			setSaveStatus('local');
		}
	} catch (e) {}
}

function restoreFromHash(compressed) {
	return loadLib('lz').then(function() {
		var html = LZString.decompressFromEncodedURIComponent(compressed);
		if (html) {
			editor.innerHTML = sanitizeHtml(html);
			showSharedBanner();
			trackEvent('share_link_opened', { method: 'hash' });
			return;
		}
		restoreFromStorage();
	}).catch(function() {
		restoreFromStorage();
	});
}

function showSharedLoadError() {
	editor.innerHTML = '<p class="text-danger"></p>';
	editor.querySelector('p').textContent = rtT('sharedLoadFailed');
}

function restoreFromGist(gistId) {
	editor.innerHTML = '<p class="text-muted"><em></em></p>';
	editor.querySelector('em').textContent = rtT('loadingShared');
	fetch('https://api.github.com/gists/' + gistId)
		.then(function(r) { return r.json(); })
		.then(function(data) {
			var files = data.files;
			var file = files && (files['document.html'] || Object.values(files)[0]);
			if (file && file.content) {
				editor.innerHTML = sanitizeHtml(file.content);
				updateCounter();
				updateEditorActions();
				showSharedBanner();
				trackEvent('share_link_opened', { method: 'gist' });
			} else {
				showSharedLoadError();
			}
		})
		.catch(function() {
			showSharedLoadError();
		});
}

function showSharedBanner() {
	var banner = document.getElementById('shared-banner');
	if (banner) banner.classList.remove('d-none');
}

function dismissSharedBanner() {
	var banner = document.getElementById('shared-banner');
	if (banner) banner.classList.add('d-none');
}

function newDocument() {
	trackEvent('new_document');
	editor.innerHTML = '';
	currentCloudDocId = null;
	currentCloudTitle = null;
	setSaveStatus('');
	history.replaceState(null, '', location.pathname);
	dismissSharedBanner();
	try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
	clearHistory();
	updateCounter();
	updateEditorActions();
}


// ── Documents on this device and templates ───────────────────────────────────
// A small library of saved copies in localStorage (separate from the single autosaved draft).
// Opening one first saves the current document into the library, so nothing is lost.
var DOCS_KEY = 'richtext-online-docs';
var DOCS_MAX = 30;

function getDocs() {
	try { var l = JSON.parse(localStorage.getItem(DOCS_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}

function putDocs(list) {
	try { localStorage.setItem(DOCS_KEY, JSON.stringify(list.slice(0, DOCS_MAX))); return true; } catch (e) { return false; }
}

function docTitle(html) {
	var d = document.createElement('div');
	d.innerHTML = sanitizeHtml(html);
	var t = (d.textContent || '').trim().split(/\n/)[0].replace(/\s+/g, ' ').slice(0, 60);
	return t || rtT('untitledDocument');
}

// Adds the current editor content to the library (newest first); returns false if storage is full.
function saveCurrentToLibrary() {
	var html = editor.innerHTML;
	if (!editor.textContent.trim() && !editor.querySelector('img, table, iframe, hr')) return true;
	var list = getDocs();
	if (list.some(function(d) { return d.content === html; })) return true;
	list.unshift({ id: Date.now().toString(36), title: docTitle(html), content: html, updated: Date.now() });
	return putDocs(list);
}

function loadDocument(html) {
	editor.innerHTML = sanitizeHtml(html);
	currentCloudDocId = null;
	currentCloudTitle = null;
	history.replaceState(null, '', location.pathname);
	dismissSharedBanner();
	saveLocal();
	setSaveStatus(editor.textContent.trim() ? 'local' : '');
	updateCounter();
	updateEditorActions();
	editor.dispatchEvent(new Event('input', { bubbles: true }));
}

var docsModal = null;

function renderDocsModal() {
	var body = docsModal.querySelector('.modal-body');
	body.textContent = '';
	function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
	var note = el('p', 'small text-muted', rtT('docsNote'));
	body.appendChild(note);
	var save = el('button', 'btn btn-primary btn-sm mb-3', rtT('docsSaveCurrent'));
	save.type = 'button';
	save.disabled = !editor.textContent.trim();
	save.onclick = function() {
		if (!saveCurrentToLibrary()) { showToast(rtT('docsFull')); return; }
		trackEvent('local_doc_save');
		renderDocsModal();
	};
	body.appendChild(save);
	var list = getDocs();
	var group = el('div', 'list-group mb-3');
	if (!list.length) group.appendChild(el('div', 'list-group-item small text-muted', rtT('docsNone')));
	list.forEach(function(d) {
		var row = el('div', 'list-group-item d-flex align-items-center gap-2');
		var info = el('div', 'flex-grow-1 text-truncate');
		info.appendChild(el('div', 'fw-semibold text-truncate', d.title));
		info.appendChild(el('div', 'small text-muted', new Date(d.updated).toLocaleString(document.documentElement.lang || undefined)));
		var open = el('button', 'btn btn-outline-primary btn-sm', rtT('docsOpen'));
		open.type = 'button';
		open.onclick = function() {
			saveCurrentToLibrary();
			loadDocument(d.content);
			trackEvent('local_doc_open');
			bootstrap.Modal.getInstance(docsModal).hide();
		};
		var del = el('button', 'btn btn-outline-danger btn-sm');
		del.type = 'button';
		del.title = del.ariaLabel = rtT('docsDelete');
		del.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';
		del.onclick = function() {
			putDocs(getDocs().filter(function(x) { return x.id !== d.id; }));
			renderDocsModal();
		};
		row.appendChild(info); row.appendChild(open); row.appendChild(del);
		group.appendChild(row);
	});
	body.appendChild(group);
	body.appendChild(el('div', 'fw-semibold small mb-2', rtT('docsTemplates')));
	var tpls = el('div', 'd-flex flex-wrap gap-2');
	[['tplBlank', ''], ['tplBlog', 'tplBlogBody'], ['tplMeeting', 'tplMeetingBody'], ['tplReport', 'tplReportBody']].forEach(function(t) {
		var b = el('button', 'btn btn-outline-secondary btn-sm', rtT(t[0]));
		b.type = 'button';
		b.onclick = function() {
			saveCurrentToLibrary();
			loadDocument(t[1] ? rtT(t[1]) : '');
			trackEvent('template_use', { template: t[0] });
			bootstrap.Modal.getInstance(docsModal).hide();
			editor.focus();
		};
		tpls.appendChild(b);
	});
	body.appendChild(tpls);
}

function openDocsModal() {
	if (EMBED.embedded) return;
	if (!docsModal) {
		docsModal = document.createElement('div');
		docsModal.className = 'modal fade';
		docsModal.tabIndex = -1;
		docsModal.setAttribute('aria-labelledby', 'docsModalLabel');
		docsModal.setAttribute('aria-hidden', 'true');
		docsModal.innerHTML = '<div class="modal-dialog"><div class="modal-content"><div class="modal-header"><h5 class="modal-title" id="docsModalLabel"></h5>' +
			'<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"></div></div></div>';
		docsModal.querySelector('.btn-close').setAttribute('aria-label', rtT('close'));
		docsModal.querySelector('.modal-title').textContent = rtT('docsTitle');
		document.body.appendChild(docsModal);
	}
	renderDocsModal();
	bootstrap.Modal.getOrCreateInstance(docsModal).show();
}

// ── Version history ──────────────────────────────────────────────────────────

function getHistory() {
	try {
		var raw = localStorage.getItem(HISTORY_KEY);
		return raw ? JSON.parse(raw) : [];
	} catch (e) {
		return [];
	}
}

function setHistory(list) {
	// History is a convenience: if storage is full, keep fewer snapshots rather than
	// competing with the live draft for space.
	while (list.length) {
		try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); return; } catch (e) { list.shift(); }
	}
	try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
}

function clearHistory() {
	lastSnapshotContent = null;
	try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
}

function takeSnapshot(content) {
	content = content !== undefined ? content : editor.innerHTML;
	if (!content || !content.trim()) return;
	if (content === lastSnapshotContent) return;
	var list = getHistory();
	list.push({ time: Date.now(), content: content });
	while (list.length > HISTORY_MAX) list.shift();
	setHistory(list);
	lastSnapshotContent = content;
}

function scheduleHistorySnapshot() {
	if (historyTimer) return;
	historyTimer = setTimeout(function() {
		historyTimer = null;
		takeSnapshot();
	}, HISTORY_INTERVAL_MS);
}

function relativeTime(timestamp) {
	var diff = Math.max(0, Date.now() - timestamp);
	var mins = Math.round(diff / 60000);
	if (mins < 1) return rtT('justNow');
	var rtf = new Intl.RelativeTimeFormat(document.documentElement.lang || 'en', { numeric: 'auto' });
	if (mins < 60) return rtf.format(-mins, 'minute');
	var hours = Math.round(mins / 60);
	if (hours < 24) return rtf.format(-hours, 'hour');
	return rtf.format(-Math.round(hours / 24), 'day');
}

function snapshotPreviewText(content) {
	var div = document.createElement('div');
	div.innerHTML = content;
	var text = (div.textContent || '').trim().replace(/\s+/g, ' ');
	return text.length > 120 ? text.slice(0, 120) + '…' : (text || rtT('emptyDocument'));
}

function openHistoryModal() {
	trackEvent('open_history');
	takeSnapshot(); // capture current state so it's not lost when restoring
	renderHistoryList();
	new bootstrap.Modal(document.getElementById('historyModal')).show();
}

function renderHistoryList() {
	var listEl = document.getElementById('history-list');
	var emptyEl = document.getElementById('history-empty');
	if (!listEl) return;
	var list = getHistory().slice().reverse(); // newest first
	listEl.innerHTML = '';
	if (list.length === 0) {
		emptyEl.style.display = '';
		return;
	}
	emptyEl.style.display = 'none';
	list.forEach(function(snap) {
		var item = document.createElement('div');
		item.className = 'list-group-item d-flex justify-content-between align-items-center gap-2';
		var info = document.createElement('div');
		info.className = 'flex-grow-1 overflow-hidden';
		var timeEl = document.createElement('div');
		timeEl.className = 'fw-semibold small';
		timeEl.textContent = relativeTime(snap.time);
		var previewEl = document.createElement('div');
		previewEl.className = 'text-muted small text-truncate';
		previewEl.textContent = snapshotPreviewText(snap.content);
		info.appendChild(timeEl);
		info.appendChild(previewEl);
		var btn = document.createElement('button');
		btn.className = 'btn btn-sm btn-outline-primary flex-shrink-0';
		btn.textContent = rtT('restore');
		btn.onclick = function() { restoreSnapshot(snap.time); };
		item.appendChild(info);
		item.appendChild(btn);
		listEl.appendChild(item);
	});
}

function restoreSnapshot(timestamp) {
	var list = getHistory();
	var snap = list.find(function(s) { return s.time === timestamp; });
	if (!snap) return;
	trackEvent('restore_snapshot');
	// Preserve current content as a snapshot before overwriting, so restoring is non-destructive.
	takeSnapshot();
	editor.innerHTML = sanitizeHtml(snap.content);
	lastSnapshotContent = editor.innerHTML;
	saveLocal();
	updateCounter();
	updateEditorActions();
	var modalEl = document.getElementById('historyModal');
	var modal = bootstrap.Modal.getInstance(modalEl);
	if (modal) modal.hide();
}

// ── Share modal ──────────────────────────────────────────────────────────────

function openShareModal() {
	if (!editor.textContent.trim()) return;
	trackEvent('open_share');
	loadLib('lz').then(showShareModal).catch(function() { alert(rtT('libLoadFailed')); });
}

function showShareModal() {
	var compressed = LZString.compressToEncodedURIComponent(editor.innerHTML);
	var shareUrl = location.origin + location.pathname + '#v1:' + compressed;
	document.getElementById('share-url-input').value = shareUrl;
	document.getElementById('share-copy-feedback').textContent = '';
	var tooLong = shareUrl.length > URL_SHARE_THRESHOLD;
	document.getElementById('share-url-warning').style.display = tooLong ? '' : 'none';
	document.getElementById('share-gist-section').style.display = tooLong ? '' : 'none';
	document.getElementById('gist-error').style.display = 'none';
	document.getElementById('gist-success').style.display = 'none';
	document.getElementById('gist-token-input').value = '';
	renderShortSection();
	new bootstrap.Modal(document.getElementById('shareModal')).show();
}


// ── Short share links (Firestore `shares`, read-only copies) ─────────────────
// Creating needs a Google sign-in (limits abuse); opening needs nothing. The id is random and
// unguessable; the owner can list and delete their copies. See firestore.rules.
var SHARE_MAX_BYTES = 200000;

function newShareId() {
	var chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
	var r = crypto.getRandomValues(new Uint8Array(16));
	for (var i = 0; i < r.length; i++) out += chars[r[i] % chars.length];
	return out;
}

function shortUrl(id) { return location.origin + '/?s=' + id; }

function renderShortSection() {
	var box = document.getElementById('share-short');
	if (!box) {
		box = document.createElement('div');
		box.id = 'share-short';
		box.className = 'mt-3';
		var anchor = document.getElementById('share-url-warning');
		anchor.parentNode.insertBefore(box, anchor);
	}
	box.textContent = '';
	var h = document.createElement('label');
	h.className = 'form-label fw-semibold small';
	h.textContent = rtT('shortHeading');
	box.appendChild(h);
	var err = document.createElement('div');
	err.className = 'text-danger small mb-1';
	err.style.display = 'none';
	function fail(msg) { err.textContent = msg; err.style.display = ''; }
	if (!currentUser) {
		var si = document.createElement('button');
		si.type = 'button';
		si.className = 'btn btn-outline-primary btn-sm d-block';
		si.textContent = rtT('shortSignIn');
		si.onclick = function() { signInWithGoogle(); };
		box.appendChild(si);
		loadFirebase().then(function() { return null; }).catch(function() {});
		return;
	}
	var create = document.createElement('button');
	create.type = 'button';
	create.className = 'btn btn-primary btn-sm mb-2';
	create.textContent = rtT('shortCreate');
	var list = document.createElement('div');
	function addRow(id) {
		var row = document.createElement('div');
		row.className = 'input-group input-group-sm mb-1';
		var inp = document.createElement('input');
		inp.type = 'text'; inp.readOnly = true; inp.dir = 'ltr';
		inp.className = 'form-control font-monospace';
		inp.value = shortUrl(id);
		var cp = document.createElement('button');
		cp.type = 'button'; cp.className = 'btn btn-outline-secondary';
		cp.title = cp.ariaLabel = rtT('shortCopy');
		cp.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-copy"></use></svg>';
		cp.onclick = function() {
			navigator.clipboard.writeText(inp.value).then(function() { showToast(rtT('copied')); trackEvent('copy_share_url'); });
		};
		var del = document.createElement('button');
		del.type = 'button'; del.className = 'btn btn-outline-danger';
		del.title = del.ariaLabel = rtT('shortStop');
		del.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>';
		del.onclick = function() {
			del.disabled = true;
			getDb().collection('shares').doc(id).delete().then(function() { row.remove(); trackEvent('short_link_delete'); })
				.catch(function(e) { del.disabled = false; fail(rtT('shortFailed', { msg: (e && e.message) || '' })); });
		};
		row.appendChild(inp); row.appendChild(cp); row.appendChild(del);
		list.insertBefore(row, list.firstChild);
	}
	create.onclick = function() {
		var html = sanitizeHtml(editor.innerHTML);
		if (html.length > SHARE_MAX_BYTES) { fail(rtT('shortTooBig')); return; }
		err.style.display = 'none';
		create.disabled = true;
		var id = newShareId();
		getDb().collection('shares').doc(id).set({
			ownerId: currentUser.uid,
			content: html,
			createdAt: firebase.firestore.FieldValue.serverTimestamp()
		}).then(function() {
			addRow(id);
			trackEvent('short_link_create');
		}).catch(function(e) { fail(rtT('shortFailed', { msg: (e && e.message) || '' })); })
		.then(function() { create.disabled = false; });
	};
	box.appendChild(create);
	box.appendChild(err);
	var yours = document.createElement('div');
	yours.className = 'small text-muted mb-1';
	yours.textContent = rtT('shortYours');
	yours.style.display = 'none';
	box.appendChild(yours);
	box.appendChild(list);
	getDb().collection('shares').where('ownerId', '==', currentUser.uid).get().then(function(snap) {
		snap.docs.map(function(d) { return { id: d.id, t: d.get('createdAt') ? d.get('createdAt').toMillis() : 0 }; })
			.sort(function(a, b) { return a.t - b.t; })
			.forEach(function(x) { addRow(x.id); });
		if (list.children.length) yours.style.display = '';
	}).catch(function() {});
}

function restoreFromShortLink(id) {
	editor.innerHTML = '<p class="text-muted"><em></em></p>';
	editor.querySelector('em').textContent = rtT('loadingShared');
	loadFirebase().then(function() { return getDb().collection('shares').doc(id).get(); }).then(function(snap) {
		var c = snap.exists && snap.get('content');
		if (typeof c !== 'string') { showSharedLoadError(); return; }
		editor.innerHTML = sanitizeHtml(c);
		updateCounter();
		updateEditorActions();
		showSharedBanner();
		trackEvent('share_link_opened', { method: 'short' });
	}).catch(showSharedLoadError);
}

function copyShareUrl() {
	var url = document.getElementById('share-url-input').value;
	navigator.clipboard.writeText(url).then(function() {
		document.getElementById('share-copy-feedback').textContent = rtT('copied');
		trackEvent('copy_share_url');
	});
}

function showGistSection() {
	document.getElementById('share-gist-section').style.display = '';
}

async function shareViaGist() {
	var token = document.getElementById('gist-token-input').value.trim();
	var errorEl = document.getElementById('gist-error');
	var successEl = document.getElementById('gist-success');
	var btn = document.getElementById('btn-share-gist');
	errorEl.style.display = 'none';
	successEl.style.display = 'none';
	if (!token) {
		errorEl.textContent = rtT('gistTokenRequired');
		errorEl.style.display = '';
		return;
	}
	btn.disabled = true;
	btn.textContent = rtT('creating');
	try {
		var resp = await fetch('https://api.github.com/gists', {
			method: 'POST',
			headers: {
				'Authorization': 'Bearer ' + token,
				'Content-Type': 'application/json',
				'Accept': 'application/vnd.github+json'
			},
			body: JSON.stringify({
				description: 'RichText.online shared document',
				public: false,
				files: { 'document.html': { content: editor.innerHTML } }
			})
		});
		if (!resp.ok) {
			var err = await resp.json().catch(function() { return {}; });
			throw new Error(err.message || rtT('gistApiError', { status: resp.status }));
		}
		var data = await resp.json();
		var shareUrl = location.origin + location.pathname + '?gist=' + data.id;
		document.getElementById('share-url-input').value = shareUrl;
		document.getElementById('share-url-warning').style.display = 'none';
		document.getElementById('share-gist-section').style.display = 'none';
		successEl.textContent = rtT('gistCreated');
		successEl.style.display = '';
		trackEvent('share_gist');
	} catch (e) {
		errorEl.textContent = e.message || rtT('gistFailed');
		errorEl.style.display = '';
	} finally {
		btn.disabled = false;
		btn.textContent = rtT('createGist');
	}
}

document.addEventListener('selectionchange', function() {
	var sel = window.getSelection();
	if (sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
		savedRange = sel.getRangeAt(0).cloneRange();
		updateToolbarState();
	}
});

var FORMAT_CMDS = ['bold', 'italic', 'underline', 'strikeThrough'];

function updateToolbarState() {
	FORMAT_CMDS.forEach(function(cmd) {
		var btn = document.getElementById('btn-' + cmd);
		if (btn) btn.classList.toggle('active', document.queryCommandState(cmd));
	});
}

function restoreSelection() {
	editor.focus();
	if (savedRange) {
		var sel = window.getSelection();
		sel.removeAllRanges();
		sel.addRange(savedRange);
	}
}

function execCmd(command) {
	restoreSelection();
	trackEvent('format', { command: command });
	document.execCommand(command, false, null);
}

// Sets dir="ltr"/"rtl" on every block the selection touches (list items and their lists included),
// so Arabic/Hebrew and English paragraphs can mix in one document. Clicking the active direction again
// removes the attribute and the paragraph goes back to automatic detection.
var DIR_BLOCKS = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,div';

function setTextDirection(dir) {
	restoreSelection();
	trackEvent('format', { command: 'direction', value: dir });
	var sel = window.getSelection();
	if (!sel.rangeCount) return;
	var range = sel.getRangeAt(0);
	function blockOf(node) {
		var el = node.nodeType === 1 ? node : node.parentElement;
		var b = el && el.closest(DIR_BLOCKS);
		return b && b !== editor && editor.contains(b) && !b.classList.contains('video-embed') ? b : null;
	}
	// Text typed straight into the editor has no block yet: wrap it in a paragraph first.
	if (!blockOf(range.startContainer)) {
		document.execCommand('formatBlock', false, 'p');
		sel = window.getSelection();
		if (!sel.rangeCount) return;
		range = sel.getRangeAt(0);
	}
	var blocks = [];
	var first = blockOf(range.startContainer), last = blockOf(range.endContainer);
	if (first) blocks.push(first);
	editor.querySelectorAll(DIR_BLOCKS).forEach(function(b) {
		if (b !== first && range.intersectsNode(b) && !b.classList.contains('video-embed')) blocks.push(b);
	});
	if (last && blocks.indexOf(last) === -1) blocks.push(last);
	if (!blocks.length) return;
	// Leaf blocks only: a wrapper <div> around paragraphs should not override them.
	blocks = blocks.filter(function(b) { return !b.querySelector(DIR_BLOCKS) || b.tagName === 'LI' || b.tagName === 'BLOCKQUOTE'; });
	var allSame = blocks.every(function(b) { return b.getAttribute('dir') === dir; });
	blocks.forEach(function(b) {
		if (allSame) b.removeAttribute('dir');
		else b.setAttribute('dir', dir);
	});
	editor.dispatchEvent(new Event('input', { bubbles: true }));
}

var colorTrackTimers = {};

function execCommandWithArg(command, arg) {
	restoreSelection();
	if (command === 'foreColor') currentForeColor = arg;
	var params = { command: command };
	if (command === 'formatBlock' || command === 'fontName' || command === 'fontSize') params.value = arg;
	if (command === 'foreColor' || command === 'hiliteColor') {
		clearTimeout(colorTrackTimers[command]);
		colorTrackTimers[command] = setTimeout(function() { trackEvent('format', params); }, 1000);
	} else {
		trackEvent('format', params);
	}
	document.execCommand(command, false, arg);
}

editor.addEventListener('beforeinput', function(e) {
	if (e.inputType !== 'insertText' || !e.data || !currentForeColor) return;
	e.preventDefault();
	var escaped = e.data.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	document.execCommand('insertHTML', false, '<font color="' + currentForeColor + '">' + escaped + '</font>');
});

function setToolbarDisabled(disabled, keepEnabledId) {
	document.getElementById('toolbar').querySelectorAll('button, select').forEach(function(el) {
		if (keepEnabledId && el.id === keepEnabledId) return;
		el.disabled = disabled;
	});
}

function toggleSource() {
	if (showingSourceCode) {
		editor.innerHTML = editor.textContent;
		editor.contentEditable = 'true';
		showingSourceCode = false;
		setToolbarDisabled(false);
		updateCounter();
		updateEditorActions();
	} else {
		trackEvent('view_source');
		editor.textContent = editor.innerHTML;
		editor.contentEditable = 'false';
		showingSourceCode = true;
		setToolbarDisabled(true, 'btn-source');
	}
}

async function copyText() {
	var sel = window.getSelection();
	if (sel && sel.toString()) {
		try { await navigator.clipboard.writeText(sel.toString()); } catch (e) { showToast(rtT('clipboardBlocked')); }
	}
}

async function pasteText() {
	try {
		var text = await navigator.clipboard.readText();
		restoreSelection();
		document.execCommand('insertText', false, text);
	} catch (err) {
		showToast(rtT('clipboardBlocked'));
	}
}

async function cutText() {
	var sel = window.getSelection();
	if (sel && sel.toString()) {
		try {
			await navigator.clipboard.writeText(sel.toString());
			document.execCommand('delete');
		} catch (e) { showToast(rtT('clipboardBlocked')); }
	}
}

var urlMode = null;

function openUrlBar(mode) {
	savedRange = savedRange || (window.getSelection().rangeCount > 0 ? window.getSelection().getRangeAt(0).cloneRange() : null);
	urlMode = mode;
	var bar = document.getElementById('url-bar');
	var input = document.getElementById('url-input');
	input.value = 'https://';
	bar.style.display = 'flex';
	input.focus();
	input.select();
}

function getVideoEmbedUrl(url) {
	var ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
	if (ytMatch) return 'https://www.youtube.com/embed/' + ytMatch[1];
	var vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
	if (vimeoMatch) return 'https://player.vimeo.com/video/' + vimeoMatch[1];
	return null;
}

function insertVideo(url) {
	var embedUrl = getVideoEmbedUrl(url);
	if (!embedUrl) {
		openUrlBar('video');
		showUrlError(rtT('unsupportedVideo'));
		return;
	}
	trackEvent('insert_video');
	restoreSelection();
	document.execCommand('insertHTML', false,
		'<div class="video-embed" contenteditable="false">' +
		'<iframe src="' + embedUrl + '" width="560" height="315" ' +
		'frameborder="0" allowfullscreen loading="lazy"></iframe>' +
		'</div><p></p>'
	);
}

function confirmUrl() {
	var url = document.getElementById('url-input').value.trim();
	var mode = urlMode;
	closeUrlBar();
	if (!url || !mode) return;
	if (mode === 'link') {
		execCommandWithArg('createLink', url);
	} else if (mode === 'image') {
		insertImageFromUrl(url);
	} else if (mode === 'video') {
		insertVideo(url);
	}
}

function showUrlError(msg) {
	var el = document.getElementById('url-error');
	el.textContent = msg;
	el.style.display = 'inline';
}

function insertImageFromUrl(url) {
	var img = new Image();
	img.onload = function() {
		trackEvent('insert_image', { source: 'url' });
		execCommandWithArg('insertImage', url);
	};
	img.onerror = function() {
		openUrlBar('image');
		showUrlError(rtT('imageLoadFailed'));
	};
	img.src = url;
}

// Large photos are scaled down and re-encoded so they fit in localStorage, the Firestore
// document limit and share links. GIF and SVG are left alone (animation / vector).
var IMAGE_MAX_SIDE = 1600;

function shrinkImage(file, done) {
	var reader = new FileReader();
	reader.onload = function(e) {
		var original = e.target.result;
		if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { done(original); return; }
		var img = new Image();
		img.onload = function() {
			var scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
			var w = Math.max(1, Math.round(img.naturalWidth * scale));
			var h = Math.max(1, Math.round(img.naturalHeight * scale));
			if (scale === 1 && original.length < 200000) { done(original); return; }
			try {
				var canvas = document.createElement('canvas');
				canvas.width = w;
				canvas.height = h;
				canvas.getContext('2d').drawImage(img, 0, 0, w, h);
				var out = file.type === 'image/jpeg' ? canvas.toDataURL('image/jpeg', 0.85) : canvas.toDataURL('image/webp', 0.85);
				// Browsers that can't write WebP silently return PNG; keep whichever is smaller.
				done(out.length < original.length ? out : original);
			} catch (err) {
				done(original);
			}
		};
		img.onerror = function() { done(original); };
		img.src = original;
	};
	reader.readAsDataURL(file);
}

function insertImageFromFile(input) {
	var file = input.files && input.files[0];
	if (!file) return;
	shrinkImage(file, function(dataUrl) {
		trackEvent('insert_image', { source: 'file' });
		restoreSelection();
		document.execCommand('insertImage', false, dataUrl);
	});
	input.value = '';
}

function closeUrlBar() {
	document.getElementById('url-bar').style.display = 'none';
	document.getElementById('url-error').style.display = 'none';
	urlMode = null;
}

document.getElementById('url-input').addEventListener('keydown', function(e) {
	if (e.key === 'Enter') confirmUrl();
	if (e.key === 'Escape') closeUrlBar();
});

function updateCounter() {
	var el = document.getElementById('counter-text') || document.getElementById('editor-counter');
	if (!el) return;
	var text = editor.textContent || '';
	var words = text.trim() ? text.trim().split(/\s+/).length : 0;
	el.textContent = rtT('counter', { words: words, chars: text.length });
}

function updateEditorActions() {
	var empty = editor.textContent.trim() === '';
	editor.classList.toggle('is-empty', empty && !editor.querySelector('img, table, iframe, hr'));
	['btn-export-menu', 'btn-share'].forEach(function(id) {
		var btn = document.getElementById(id);
		if (btn) btn.disabled = empty;
	});
	updateCloudButtons();
}

function cleanPastedHtml(html) {
	return html
		.replace(/<o:[^>]*>[\s\S]*?<\/o:[^>]*>/gi, '')   // Word <o:p> tags
		.replace(/<\/?(o|w|m):[^>]*>/gi, '')              // remaining Office namespace tags
		.replace(/\s*mso-[^:;}"']+:[^;}"']+;?/gi, '')    // MSO CSS properties
		.replace(/\s*MARGIN:\s*0[^;]*;?/gi, '')           // Word default margin resets
		.replace(/<!--\[if[^\]]*\]>[\s\S]*?<!\[endif\]-->/gi, '') // conditional comments
		.replace(/<!--.*?-->/gs, '')                       // remaining HTML comments
		.replace(/<span\s*style="\s*"[^>]*>/gi, '<span>') // empty style attrs on span
		.replace(/<span>(<\/span>)?/gi, '$1')             // now-empty spans
		.replace(/style="[^"]*font-family[^"]*"/gi, '')   // strip font-family (Word fonts)
		.replace(/\s{2,}/g, ' ');                         // collapse whitespace
}

editor.addEventListener('paste', function(e) {
	var html = e.clipboardData && e.clipboardData.getData('text/html');
	if (!html) {
		if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length && insertImageFiles(e.clipboardData.files)) e.preventDefault();
		return;
	}
	e.preventDefault();
	var cleaned = cleanPastedHtml(html);
	document.execCommand('insertHTML', false, cleaned);
});


// ── Image and link popover ───────────────────────────────────────────────────
// Click an image or link in the editor to adjust it. Built in JS so it adds no page markup.
var pop = null;
var popTarget = null;

function popBtn(icon, label, fn) {
	var b = document.createElement('button');
	b.type = 'button';
	b.className = 'btn btn-sm btn-outline-secondary';
	b.title = label;
	b.setAttribute('aria-label', label);
	b.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-' + icon + '"></use></svg>';
	b.onmousedown = function(e) { e.preventDefault(); };
	b.onclick = fn;
	return b;
}

function popChanged() {
	editor.dispatchEvent(new Event('input', { bubbles: true }));
	positionPop();
}

var handle = null;

// A square at the image's bottom-right corner: drag it to resize (width in %, height follows).
function setHandle() {
	if (!popTarget || popTarget.tagName !== 'IMG' || !popTarget.isConnected) { if (handle) handle.style.display = 'none'; return; }
	if (!handle) {
		handle = document.createElement('div');
		handle.id = 'rt-handle';
		handle.style.display = 'none';
		handle.addEventListener('pointerdown', function(e) {
			if (!popTarget) return;
			e.preventDefault();
			handle.setPointerCapture(e.pointerId);
			var img = popTarget, startX = e.clientX, startW = img.getBoundingClientRect().width, full = editor.clientWidth;
			function move(ev) {
				var w = Math.max(full * 0.1, Math.min(full, startW + (ev.clientX - startX) * (document.dir === 'rtl' || getComputedStyle(editor).direction === 'rtl' ? -1 : 1)));
				img.style.width = Math.round(w / full * 100) + '%';
				img.style.height = 'auto';
				img.removeAttribute('width'); img.removeAttribute('height');
				var rg = pop && pop.querySelector('input[type=range]'); if (rg) rg.value = Math.round(w / full * 100);
				positionPop();
			}
			function up() { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); editor.dispatchEvent(new Event('input', { bubbles: true })); }
			handle.addEventListener('pointermove', move);
			handle.addEventListener('pointerup', up);
		});
		document.body.appendChild(handle);
	}
	handle.title = rtT('popResize');
	var r = popTarget.getBoundingClientRect();
	var rtl = getComputedStyle(editor).direction === 'rtl';
	handle.style.left = ((rtl ? r.left : r.right) - 7) + 'px';
	handle.style.top = (r.bottom - 7) + 'px';
	handle.style.cursor = rtl ? 'nesw-resize' : 'nwse-resize';
	handle.style.display = 'block';
}

function closePop() {
	if (handle) handle.style.display = 'none';
	if (pop) pop.style.display = 'none';
	if (popTarget && popTarget.classList) popTarget.classList.remove('rt-selected');
	popTarget = null;
}

function positionPop() {
	if (!pop || !popTarget || !popTarget.isConnected) { closePop(); return; }
	var r = popTarget.getBoundingClientRect();
	pop.style.display = 'flex';
	var top = r.bottom + 6;
	if (top + pop.offsetHeight > window.innerHeight) top = Math.max(6, r.top - pop.offsetHeight - 6);
	var left = Math.min(Math.max(6, r.left), Math.max(6, window.innerWidth - pop.offsetWidth - 6));
	pop.style.top = top + 'px';
	pop.style.left = left + 'px';
	setHandle();
}

function showPop(el) {
	if (!isInEditMode || showingSourceCode) return;
	if (!pop) {
		pop = document.createElement('div');
		pop.id = 'rt-pop';
		pop.className = 'bg-body border rounded shadow-sm p-1 gap-1 align-items-center flex-wrap';
		pop.style.display = 'none';
		document.body.appendChild(pop);
	}
	closePop();
	popTarget = el;
	pop.textContent = '';
	if (el.tagName === 'IMG') {
		el.classList.add('rt-selected');
		var range = document.createElement('input');
		range.type = 'range';
		range.min = 10; range.max = 100; range.step = 5;
		range.className = 'form-range';
		range.style.width = '110px';
		range.title = range.ariaLabel = rtT('popImageWidth');
		var cur = parseInt(el.style.width, 10);
		range.value = cur || Math.min(100, Math.round(el.getBoundingClientRect().width / editor.clientWidth * 100));
		range.oninput = function() { el.style.width = range.value + '%'; el.style.height = 'auto'; el.removeAttribute('width'); el.removeAttribute('height'); popChanged(); };
		pop.appendChild(range);
		[['align-left', 'popAlignLeft', '0', 'auto'], ['align-center', 'popAlignCenter', 'auto', 'auto'], ['align-right', 'popAlignRight', 'auto', '0']].forEach(function(a) {
			pop.appendChild(popBtn(a[0], rtT(a[1]), function() {
				el.style.cssFloat = '';
				el.style.display = 'block';
				el.style.marginLeft = a[2];
				el.style.marginRight = a[3];
				el.style.marginBottom = '';
				popChanged();
			}));
		});
		[['outdent', 'popFloatLeft', 'left', '0 1rem .5rem 0'], ['indent', 'popFloatRight', 'right', '0 0 .5rem 1rem']].forEach(function(f) {
			pop.appendChild(popBtn(f[0], rtT(f[1]), function() {
				el.style.display = '';
				el.style.cssFloat = f[2];
				el.style.margin = f[3];
				popChanged();
			}));
		});
		var alt = document.createElement('input');
		alt.type = 'text';
		alt.className = 'form-control form-control-sm';
		alt.style.width = '180px';
		alt.placeholder = rtT('popAltText');
		alt.setAttribute('aria-label', rtT('popAltText'));
		alt.value = el.getAttribute('alt') || '';
		alt.oninput = function() { el.setAttribute('alt', alt.value); popChanged(); };
		alt.onkeydown = function(e) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); closePop(); } };
		pop.appendChild(alt);
		pop.appendChild(popBtn('trash', rtT('popRemoveImage'), function() { var t = el; closePop(); t.remove(); popChanged(); }));
	} else {
		var url = document.createElement('input');
		url.type = 'text';
		url.className = 'form-control form-control-sm';
		url.style.width = '220px';
		url.dir = 'ltr';
		url.setAttribute('aria-label', rtT('popLinkUrl'));
		url.value = el.getAttribute('href') || '';
		function apply() {
			var v = url.value.trim();
			if (v && !/^\s*(javascript|data|vbscript):/i.test(v)) { el.setAttribute('href', v); popChanged(); }
		}
		url.onkeydown = function(e) { if (e.key === 'Enter') { e.preventDefault(); apply(); closePop(); } if (e.key === 'Escape') closePop(); };
		pop.appendChild(url);
		pop.appendChild(popBtn('check', rtT('popApply'), function() { apply(); closePop(); }));
		pop.appendChild(popBtn('arrow-up-right-from-square', rtT('popOpenLink'), function() {
			var h = el.getAttribute('href') || '';
			if (/^(https?:|mailto:)/i.test(h)) window.open(h, '_blank', 'noopener');
		}));
		pop.appendChild(popBtn('link-slash', rtT('popRemoveLink'), function() {
			var t = el, p = t.parentNode;
			closePop();
			while (t.firstChild) p.insertBefore(t.firstChild, t);
			t.remove();
			p.normalize();
			popChanged();
		}));
	}
	positionPop();
}

editor.addEventListener('click', function(e) {
	var el = e.target.closest && e.target.closest('img, a[href]');
	if (el && editor.contains(el)) showPop(el); else closePop();
});
document.addEventListener('mousedown', function(e) {
	if (pop && popTarget && !pop.contains(e.target) && !editor.contains(e.target)) closePop();
});
document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && popTarget && !pop.contains(e.target)) closePop(); });
window.addEventListener('scroll', positionPop, true);
window.addEventListener('resize', positionPop);

// Pasted or dropped image files are scaled like uploaded ones and inserted at the cursor.
function insertImageFiles(files) {
	var imgs = Array.prototype.filter.call(files || [], function(f) { return /^image\//.test(f.type); });
	imgs.forEach(function(file) {
		shrinkImage(file, function(dataUrl) {
			trackEvent('insert_image', { source: 'paste_or_drop' });
			editor.focus();
			document.execCommand('insertImage', false, dataUrl);
		});
	});
	return imgs.length > 0;
}

editor.addEventListener('drop', function(e) {
	if (!isInEditMode || !e.dataTransfer || !e.dataTransfer.files.length) return;
	var has = Array.prototype.some.call(e.dataTransfer.files, function(f) { return /^image\//.test(f.type); });
	if (!has) return;
	e.preventDefault();
	var pt = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
	if (pt) { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(pt); }
	insertImageFiles(e.dataTransfer.files);
});

editor.addEventListener('input', function() {
	updateCounter();
	updateEditorActions();
	if (EMBED.embedded) {
		notifyParentOfChange();
		return;
	}
	if (currentCloudDocId) setSaveStatus('dirty');
	clearTimeout(saveTimer);
	saveTimer = setTimeout(function() {
		if (pauseAutosave) return;
		if (saveLocal() && !currentCloudDocId) setSaveStatus(editor.textContent.trim() ? 'local' : '');
	}, 500);
	scheduleHistorySnapshot();
});

// Another tab saved a different draft. Hold our own autosave until the person chooses,
// and keep our version in history so neither side's work is lost.
window.addEventListener('storage', function(e) {
	if (EMBED.embedded || e.storageArea !== localStorage || e.key !== STORAGE_KEY) return;
	if (document.getElementById('tab-conflict')) return;
	if ((e.newValue || '') === editor.innerHTML) return;
	takeSnapshot();
	pauseAutosave = true;
	var bar = document.createElement('div');
	bar.id = 'tab-conflict';
	bar.className = 'alert alert-warning d-flex align-items-center flex-wrap gap-2 py-2 px-3 mb-2 small';
	bar.setAttribute('role', 'alert');
	var text = document.createElement('span');
	text.style.flex = '1 1 240px';
	text.textContent = rtT('otherTabChanged');
	var load = document.createElement('button');
	load.type = 'button';
	load.className = 'btn btn-sm btn-warning';
	load.textContent = rtT('loadOtherTab');
	var keep = document.createElement('button');
	keep.type = 'button';
	keep.className = 'btn btn-sm btn-outline-secondary';
	keep.textContent = rtT('keepMine');
	function finish() { bar.remove(); pauseAutosave = false; }
	load.addEventListener('click', function() {
		var latest = '';
		try { latest = localStorage.getItem(STORAGE_KEY) || ''; } catch (err) {}
		editor.innerHTML = sanitizeHtml(latest);
		finish();
		updateCounter();
		updateEditorActions();
		setSaveStatus(editor.textContent.trim() ? 'local' : '');
	});
	keep.addEventListener('click', function() {
		finish();
		if (saveLocal() && !currentCloudDocId) setSaveStatus(editor.textContent.trim() ? 'local' : '');
	});
	bar.appendChild(text);
	bar.appendChild(load);
	bar.appendChild(keep);
	var toolbar = document.getElementById('toolbar');
	toolbar.parentNode.insertBefore(bar, toolbar);
});

function clearAll() {
	trackEvent('clear_all');
	editor.focus();
	document.execCommand('selectAll');
	document.execCommand('delete');
	currentForeColor = null;
	if (!EMBED.embedded) {
		try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
		clearHistory();
		if (!currentCloudDocId) setSaveStatus('');
	}
	updateCounter();
	updateEditorActions();
}

function printDocument() {
	trackEvent('print');
	window.print();
}

function exportPDF() {
	trackEvent('export_pdf');
	var win = window.open('', '_blank');
	if (!win) return;
	win.document.write(
		'<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Document</title>' +
		'<style>body{font-family:sans-serif;padding:2cm;line-height:1.6;max-width:800px;margin:auto}' +
		'img{max-width:100%}table{border-collapse:collapse;width:100%}' +
		'td,th{border:1px solid #ccc;padding:8px}' +
		'pre{background:#f0f0f0;padding:1em;border-radius:4px;white-space:pre-wrap}' +
		'blockquote{border-left:4px solid #ccc;margin:0;padding:0 1em;color:#555;font-style:italic}' +
		'</style></head><body>' + editor.innerHTML + '</body></html>'
	);
	win.document.close();
	win.focus();
	win.print();
	win.close();
}

// The editor's HTML without transient UI such as find-and-replace highlights.
function exportableHtml() {
	var clone = editor.cloneNode(true);
	clone.querySelectorAll('mark.find-match').forEach(function(m) {
		while (m.firstChild) m.parentNode.insertBefore(m.firstChild, m);
		m.remove();
	});
	return clone.innerHTML;
}

function downloadBlob(blob, filename) {
	var a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function() { URL.revokeObjectURL(a.href); }, 1000);
}

function exportHTML() {
	trackEvent('export_html');
	var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>' + exportableHtml() + '</body></html>';
	downloadBlob(new Blob([html], { type: 'text/html' }), 'document.html');
}

function exportText() {
	trackEvent('export_text');
	downloadBlob(new Blob([editor.innerText], { type: 'text/plain;charset=utf-8' }), 'document.txt');
}

var exporterLoading = null;
function loadExporter() {
	if (window.RTExport) return Promise.resolve();
	if (exporterLoading) return exporterLoading;
	exporterLoading = new Promise(function(resolve, reject) {
		var el = document.createElement('script');
		el.src = '/export.js?v=2';
		el.onload = resolve;
		el.onerror = function() { exporterLoading = null; reject(new Error('Could not load export.js')); };
		document.head.appendChild(el);
	});
	return exporterLoading;
}

function exportMarkdown() {
	trackEvent('export_markdown');
	loadExporter()
		.then(function() { downloadBlob(new Blob([RTExport.toMarkdown(editor)], { type: 'text/markdown;charset=utf-8' }), 'document.md'); })
		.catch(function() { showToast(rtT('exportFailed')); });
}

function exportDocx() {
	trackEvent('export_docx');
	loadExporter()
		.then(function() { return RTExport.toDocx(editor); })
		.then(function(blob) { downloadBlob(blob, 'document.docx'); })
		.catch(function() { showToast(rtT('exportFailed')); });
}

function copyViaSelection() {
	var sel = window.getSelection(), saved = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null, ok = false;
	var range = document.createRange();
	range.selectNodeContents(editor);
	sel.removeAllRanges();
	sel.addRange(range);
	try { ok = document.execCommand('copy'); } catch (e) {}
	sel.removeAllRanges();
	if (saved) sel.addRange(saved);
	showToast(rtT(ok ? 'copied' : 'clipboardBlocked'));
}

async function copyFormatted() {
	trackEvent('copy_formatted');
	var html = exportableHtml(), text = editor.innerText;
	try {
		if (!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write)) throw new Error('unsupported');
		await navigator.clipboard.write([new ClipboardItem({
			'text/html': new Blob([html], { type: 'text/html' }),
			'text/plain': new Blob([text], { type: 'text/plain' })
		})]);
		showToast(rtT('copied'));
	} catch (e) {
		copyViaSelection();
	}
}

async function copyHtml() {
	trackEvent('copy_html');
	try {
		await navigator.clipboard.writeText(exportableHtml());
		showToast(rtT('copied'));
	} catch (e) {
		// Older Safari and some webviews refuse the async API; a hidden textarea still works there.
		var ta = document.createElement('textarea'), ok = false;
		ta.value = exportableHtml();
		ta.setAttribute('readonly', '');
		ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
		document.body.appendChild(ta);
		ta.select();
		try { ok = document.execCommand('copy'); } catch (err) {}
		ta.remove();
		showToast(rtT(ok ? 'copied' : 'clipboardBlocked'));
	}
}

// ── Small status messages ─────────────────────────────────────────────────────

var toastTimer = null;
function showToast(text) {
	var t = document.getElementById('rt-toast');
	if (!t) {
		t = document.createElement('div');
		t.id = 'rt-toast';
		t.setAttribute('role', 'status');
		t.setAttribute('aria-live', 'polite');
		document.body.appendChild(t);
	}
	t.textContent = text;
	t.classList.add('show');
	clearTimeout(toastTimer);
	toastTimer = setTimeout(function() { t.classList.remove('show'); }, 2600);
}

// Tells people where their work is: this browser, or their account.
function setSaveStatus(kind) {
	if (EMBED.embedded) return;
	var el = document.getElementById('save-status');
	if (!el) return;
	var key = { local: 'savedLocal', cloud: 'savedCloud', dirty: 'cloudDirty', failed: 'saveLocalFailed' }[kind];
	el.textContent = key ? rtT(key) : '';
	el.classList.toggle('text-warning-emphasis', kind === 'dirty');
	el.classList.toggle('text-danger', kind === 'failed');
}

function showCloudHint() {
	var toolbar = document.getElementById('toolbar');
	if (EMBED.embedded || !toolbar || document.getElementById('cloud-hint')) return;
	var bar = document.createElement('div');
	bar.id = 'cloud-hint';
	bar.className = 'alert alert-success d-flex align-items-center gap-2 py-2 px-3 mb-2 small';
	bar.setAttribute('role', 'status');
	var text = document.createElement('span');
	text.style.flex = '1';
	text.textContent = rtT('cloudHint');
	var close = document.createElement('button');
	close.type = 'button';
	close.className = 'btn-close';
	close.setAttribute('aria-label', rtT('close'));
	var btn = document.getElementById('btn-cloud-save');
	function done() { bar.remove(); if (btn) btn.classList.remove('pulse'); }
	close.addEventListener('click', done);
	bar.appendChild(text);
	bar.appendChild(close);
	toolbar.parentNode.insertBefore(bar, toolbar);
	if (btn) btn.classList.add('pulse');
	setTimeout(done, 20000);
}

function toggleMarkdown() {
	var editorEl = document.getElementById('editor');
	var counterEl = document.getElementById('editor-counter');
	var markdownPane = document.getElementById('markdown-pane');
	var btn = document.getElementById('btn-markdown');

	isMarkdownMode = !isMarkdownMode;
	trackEvent('toggle_markdown', { enabled: isMarkdownMode });

	if (isMarkdownMode) {
		editorEl.classList.add('d-none');
		counterEl.classList.add('d-none');
		markdownPane.classList.remove('d-none');
		btn.classList.replace('btn-outline-secondary', 'btn-primary');
		setToolbarDisabled(true, 'btn-markdown');
		document.getElementById('markdown-input').focus();
		loadLib('marked');
	} else {
		editorEl.classList.remove('d-none');
		counterEl.classList.remove('d-none');
		markdownPane.classList.add('d-none');
		btn.classList.replace('btn-primary', 'btn-outline-secondary');
		setToolbarDisabled(false);
	}
}

var mdInput = document.getElementById('markdown-input');
if (mdInput) {
	mdInput.addEventListener('input', function() {
		var text = this.value;
		loadLib('marked').then(function() {
			document.getElementById('markdown-preview').innerHTML = DOMPurify.sanitize(marked.parse(text));
		}).catch(function() {
			document.getElementById('markdown-preview').textContent = rtT('libLoadFailed');
		});
	});
}

function insertTable(rows, cols) {
	trackEvent('insert_table', { rows: rows, cols: cols });
	var html = '<table><tbody>';
	for (var r = 0; r < rows; r++) {
		html += '<tr>';
		for (var c = 0; c < cols; c++) {
			html += r === 0 ? '<th><br></th>' : '<td><br></td>';
		}
		html += '</tr>';
	}
	html += '</tbody></table><p></p>';
	restoreSelection();
	document.execCommand('insertHTML', false, html);
}

function getTableCell() {
	var sel = window.getSelection();
	if (!sel || sel.rangeCount === 0) return null;
	var node = sel.anchorNode;
	while (node && node !== editor) {
		if (node.nodeName === 'TD' || node.nodeName === 'TH') return node;
		node = node.parentNode;
	}
	return null;
}

function tableAddRowAfter() {
	var cell = getTableCell();
	if (!cell) return;
	var row = cell.closest('tr');
	var colCount = row.cells.length;
	var newRow = document.createElement('tr');
	for (var i = 0; i < colCount; i++) {
		var td = document.createElement('td');
		td.innerHTML = '<br>';
		newRow.appendChild(td);
	}
	row.parentNode.insertBefore(newRow, row.nextSibling);
}

function tableDeleteRow() {
	var cell = getTableCell();
	if (!cell) return;
	var row = cell.closest('tr');
	var tbody = row.parentNode;
	if (tbody.rows.length === 1) {
		tbody.closest('table').remove();
	} else {
		row.remove();
	}
}

function tableAddColAfter() {
	var cell = getTableCell();
	if (!cell) return;
	var table = cell.closest('table');
	var colIndex = cell.cellIndex;
	Array.from(table.rows).forEach(function(row) {
		var newCell = row.insertCell(colIndex + 1);
		newCell.innerHTML = '<br>';
	});
}

function tableDeleteCol() {
	var cell = getTableCell();
	if (!cell) return;
	var table = cell.closest('table');
	var colIndex = cell.cellIndex;
	if (table.rows[0] && table.rows[0].cells.length === 1) {
		table.remove();
		return;
	}
	Array.from(table.rows).forEach(function(row) {
		if (row.cells[colIndex]) row.deleteCell(colIndex);
	});
}

var isCharPickerOpen = false;

function openCharPicker() {
	var panel = document.getElementById('char-picker');
	isCharPickerOpen = !isCharPickerOpen;
	if (isCharPickerOpen) trackEvent('open_char_picker');
	panel.style.display = isCharPickerOpen ? 'block' : 'none';
}

function closeCharPicker() {
	isCharPickerOpen = false;
	var panel = document.getElementById('char-picker');
	if (panel) panel.style.display = 'none';
}

function insertChar(ch) {
	restoreSelection();
	document.execCommand('insertText', false, ch);
	editor.focus();
}

var isDarkMode = false;
var THEME_KEY = 'richtext-online-theme';

function applyDarkMode(on) {
	isDarkMode = on;
	document.documentElement.setAttribute('data-bs-theme', on ? 'dark' : 'light');
	document.body.classList.toggle('dark-mode', on);
	var btn = document.getElementById('btn-dark-mode');
	if (btn) {
		btn.innerHTML = on ? '<svg class="icon" aria-hidden="true"><use href="#i-sun"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-moon"></use></svg>';
		btn.title = on ? rtT('lightMode') : rtT('darkMode');
	}
}

function toggleDarkMode() {
	applyDarkMode(!isDarkMode);
	trackEvent('toggle_dark_mode', { enabled: isDarkMode });
	if (!EMBED.embedded) {
		try { localStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light'); } catch (e) {}
	}
}

// A saved choice wins; otherwise follow the system setting. Embeds stay light (the host
// page controls them, and we never read the visitor's storage there).
(function initTheme() {
	if (EMBED.embedded) return;
	var saved = null;
	try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
	var dark = saved ? saved === 'dark' : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
	if (dark) applyDarkMode(true);
})();

var isFullscreen = false;

var findMatches = [];
var findIndex = -1;
var lastFindTerm = '';

function openFindReplace() {
	trackEvent('open_find_replace');
	var bar = document.getElementById('find-replace-bar');
	bar.style.display = 'block';
	document.getElementById('find-input').focus();
}

function closeFindReplace() {
	document.getElementById('find-replace-bar').style.display = 'none';
	clearFindHighlights();
	findMatches = [];
	findIndex = -1;
	lastFindTerm = '';
	document.getElementById('find-status').textContent = '';
}

function clearFindHighlights() {
	editor.querySelectorAll('mark.find-match').forEach(function(m) {
		var parent = m.parentNode;
		while (m.firstChild) parent.insertBefore(m.firstChild, m);
		parent.removeChild(m);
		parent.normalize();
	});
}

function highlightMatches(term) {
	clearFindHighlights();
	findMatches = [];
	lastFindTerm = term;
	findIndex = -1;
	if (!term) return;
	editor.normalize();
	var walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
	var nodes = [];
	var node;
	while ((node = walker.nextNode())) nodes.push(node);
	var lowerTerm = term.toLowerCase();
	nodes.forEach(function(textNode) {
		var text = textNode.nodeValue;
		var lowerText = text.toLowerCase();
		var lastIndex = 0;
		var idx;
		var frag = document.createDocumentFragment();
		var didSplit = false;
		while ((idx = lowerText.indexOf(lowerTerm, lastIndex)) !== -1) {
			if (idx > lastIndex) frag.appendChild(document.createTextNode(text.slice(lastIndex, idx)));
			var mark = document.createElement('mark');
			mark.className = 'find-match';
			mark.textContent = text.slice(idx, idx + term.length);
			findMatches.push(mark);
			frag.appendChild(mark);
			lastIndex = idx + term.length;
			didSplit = true;
		}
		if (didSplit) {
			if (lastIndex < text.length) frag.appendChild(document.createTextNode(text.slice(lastIndex)));
			textNode.parentNode.replaceChild(frag, textNode);
		}
	});
}

function updateFindStatus() {
	var el = document.getElementById('find-status');
	if (!el) return;
	if (findMatches.length === 0) {
		el.textContent = lastFindTerm ? rtT('noMatches') : '';
	} else {
		el.textContent = rtT('matchOf', { current: findIndex + 1, total: findMatches.length });
	}
}

function scrollToMatch(idx) {
	findMatches.forEach(function(m, i) {
		m.classList.toggle('find-match-current', i === idx);
	});
	if (findMatches[idx] && findMatches[idx].scrollIntoView) {
		findMatches[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
	}
}

function findNext() {
	var term = document.getElementById('find-input').value;
	if (term !== lastFindTerm) highlightMatches(term);
	if (findMatches.length === 0) { updateFindStatus(); return; }
	findIndex = (findIndex + 1) % findMatches.length;
	scrollToMatch(findIndex);
	updateFindStatus();
}

function findPrev() {
	var term = document.getElementById('find-input').value;
	if (term !== lastFindTerm) highlightMatches(term);
	if (findMatches.length === 0) { updateFindStatus(); return; }
	findIndex = (findIndex - 1 + findMatches.length) % findMatches.length;
	scrollToMatch(findIndex);
	updateFindStatus();
}

function replaceOne() {
	var term = document.getElementById('find-input').value;
	var replacement = document.getElementById('replace-input').value;
	if (term !== lastFindTerm) highlightMatches(term);
	if (findMatches.length === 0) { updateFindStatus(); return; }
	if (findIndex < 0) findIndex = 0;
	var match = findMatches[findIndex];
	match.parentNode.replaceChild(document.createTextNode(replacement), match);
	var savedIndex = findIndex;
	highlightMatches(term);
	findIndex = findMatches.length > 0 ? Math.min(savedIndex, findMatches.length - 1) : -1;
	if (findIndex >= 0) scrollToMatch(findIndex);
	updateFindStatus();
}

function replaceAll() {
	var term = document.getElementById('find-input').value;
	var replacement = document.getElementById('replace-input').value;
	if (term !== lastFindTerm) highlightMatches(term);
	if (findMatches.length === 0) { updateFindStatus(); return; }
	trackEvent('replace_all', { count: findMatches.length });
	findMatches.forEach(function(match) {
		match.parentNode.replaceChild(document.createTextNode(replacement), match);
	});
	findMatches = [];
	findIndex = -1;
	lastFindTerm = '';
	var el = document.getElementById('find-status');
	if (el) el.textContent = rtT('allReplaced');
}

function toggleFullscreen() {
	var container = document.querySelector('.container-lg');
	var btn = document.getElementById('btn-fullscreen');
	isFullscreen = !isFullscreen;
	trackEvent('toggle_fullscreen', { enabled: isFullscreen });
	container.classList.toggle('editor-fullscreen', isFullscreen);
	if (btn) {
		btn.innerHTML = isFullscreen ? '<svg class="icon" aria-hidden="true"><use href="#i-compress"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-expand"></use></svg>';
		btn.title = isFullscreen ? rtT('exitFullscreen') : rtT('fullscreen');
	}
}

function toggleEdit() {
	var btn = document.getElementById('btn-toggle-edit');
	if (isInEditMode) {
		editor.contentEditable = 'false';
		isInEditMode = false;
		trackEvent('toggle_edit', { enabled: false });
		btn.textContent = rtT('editingOff');
		btn.classList.replace('btn-success', 'btn-outline-danger');
		setToolbarDisabled(true, 'btn-toggle-edit');
	} else {
		editor.contentEditable = 'true';
		isInEditMode = true;
		trackEvent('toggle_edit', { enabled: true });
		btn.textContent = rtT('editingOn');
		btn.classList.replace('btn-outline-danger', 'btn-success');
		setToolbarDisabled(false);
		updateEditorActions();
	}
}

document.addEventListener('keydown', function(e) {
	var mod = e.ctrlKey || e.metaKey;
	if (mod && e.key === 'h') {
		e.preventDefault();
		openFindReplace();
	}
});

document.getElementById('find-input') && document.getElementById('find-input').addEventListener('keydown', function(e) {
	if (e.key === 'Enter') { e.shiftKey ? findPrev() : findNext(); }
	if (e.key === 'Escape') closeFindReplace();
});

(function() {
	var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
	if (!/Mac/i.test(platform)) return;
	document.querySelectorAll('.key-mod').forEach(function(el) {
		el.textContent = '⌘';
	});
	var redoCell = document.getElementById('shortcut-redo');
	if (redoCell) redoCell.innerHTML = '<kbd>⌘ + Shift + Z</kbd>';
})();

// Toolbar menus use fixed positioning so they are not clipped by the phone-width scrolling toolbar.
(function initToolbarMenus() {
	if (!window.bootstrap) return;
	document.querySelectorAll('#toolbar [data-bs-toggle="dropdown"]').forEach(function(el) {
		bootstrap.Dropdown.getOrCreateInstance(el, { popperConfig: function(cfg) { cfg.strategy = 'fixed'; return cfg; } });
	});
})();

// Installable and usable offline. The worker is network-first, so deployments are never masked by a stale cache.
if ('serviceWorker' in navigator && !EMBED.embedded && (location.protocol === 'https:' || location.hostname === 'localhost')) {
	window.addEventListener('load', function() {
		navigator.serviceWorker.register('/sw.js').catch(function() {});
		// The worker only sees requests made after it takes control, so hand it what this visit already loaded.
		navigator.serviceWorker.ready.then(function(reg) {
			var urls = performance.getEntriesByType('resource').map(function(r) { return r.name; });
			urls.push(location.origin + location.pathname);
			if (reg.active) reg.active.postMessage({ type: 'precache', urls: urls });
		}).catch(function() {});
	});
}

// ── Language suggestion ──────────────────────────────────────────────────────
// Shown only on the English page, only when the browser's first language has a translation, and never
// replaces the page or redirects: it is a dismissible link. Each message is written in its own language.

var LANG_SUGGESTIONS = {
	ja: { path: '/ja/', text: 'このサイトは日本語でもご利用いただけます。', cta: '日本語で開く', close: '閉じる' },
	fr: { path: '/fr/', text: 'Ce site est disponible en français.', cta: 'Passer en français', close: 'Fermer' },
	es: { path: '/es/', text: 'Este sitio está disponible en español.', cta: 'Cambiar a español', close: 'Cerrar' },
	ar: { path: '/ar/', text: 'هذا الموقع متاح بالعربية.', cta: 'التبديل إلى العربية', close: 'إغلاق' },
	pt: { path: '/pt/', text: 'Este site está disponível em português.', cta: 'Mudar para português', close: 'Fechar' },
	ru: { path: '/ru/', text: 'Этот сайт доступен на русском языке.', cta: 'Открыть на русском', close: 'Закрыть' },
	de: { path: '/de/', text: 'Diese Website ist auch auf Deutsch verfügbar.', cta: 'Auf Deutsch öffnen', close: 'Schließen' },
	zh: { path: '/zh/', lang: 'zh-Hans', text: '本网站也提供简体中文版本。', cta: '切换到简体中文', close: '关闭' },
	ko: { path: '/ko/', text: '이 사이트는 한국어로도 이용하실 수 있습니다.', cta: '한국어로 열기', close: '닫기' },
	vi: { path: '/vi/', text: 'Trang web này cũng có tiếng Việt.', cta: 'Chuyển sang tiếng Việt', close: 'Đóng' },
	id: { path: '/id/', text: 'Situs ini juga tersedia dalam Bahasa Indonesia.', cta: 'Buka dalam Bahasa Indonesia', close: 'Tutup' }
};
var LANG_DISMISS_KEY = 'richtext-online-lang-dismissed';

function suggestLanguage() {
	if (EMBED.embedded || document.documentElement.lang !== 'en') return;
	// A shared document lives in this URL's hash/query; the link would lose it.
	if (location.hash.indexOf('#v1:') === 0 || location.search.indexOf('gist=') !== -1) return;
	var first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
	var tag = first.toLowerCase(), code = tag.split('-')[0];
	// Traditional Chinese readers (zh-TW, zh-HK, zh-Hant) should not be sent to the Simplified page.
	if (code === 'zh' && /-(tw|hk|mo|hant)\b/.test(tag)) return;
	var s = LANG_SUGGESTIONS[code];
	var toolbar = document.getElementById('toolbar');
	if (!s || !toolbar) return;
	try { if (localStorage.getItem(LANG_DISMISS_KEY) === '1') return; } catch (e) {}

	var bar = document.createElement('div');
	bar.id = 'lang-suggestion';
	bar.className = 'alert alert-info d-flex align-items-center gap-2 py-2 px-3 mb-2 small';
	bar.setAttribute('role', 'note');
	bar.lang = s.lang || code;
	bar.dir = code === 'ar' ? 'rtl' : 'ltr';

	var text = document.createElement('span');
	text.style.flex = '1';
	text.textContent = s.text;
	var link = document.createElement('a');
	link.className = 'btn btn-sm btn-primary text-nowrap';
	link.href = s.path;
	link.hreflang = s.lang || code;
	link.textContent = s.cta;
	var close = document.createElement('button');
	close.type = 'button';
	close.className = 'btn-close';
	close.setAttribute('aria-label', s.close);

	function remember() { try { localStorage.setItem(LANG_DISMISS_KEY, '1'); } catch (e) {} }
	link.addEventListener('click', function() {
		remember();
		trackEvent('language_suggestion', { action: 'accept', language: code });
	});
	close.addEventListener('click', function() {
		remember();
		bar.remove();
		trackEvent('language_suggestion', { action: 'dismiss', language: code });
	});

	bar.appendChild(text);
	bar.appendChild(link);
	bar.appendChild(close);
	toolbar.parentNode.insertBefore(bar, toolbar);
	trackEvent('language_suggestion', { action: 'shown', language: code });
}

suggestLanguage();

if (typeof module !== 'undefined' && module.exports) {
	module.exports = {
		toggleFullscreen,
		insertImageFromFile,
		exportPDF,
		insertTable,
		getTableCell,
		tableAddRowAfter,
		tableDeleteRow,
		tableAddColAfter,
		tableDeleteCol,
		getVideoEmbedUrl,
		insertVideo,
		openCharPicker,
		closeCharPicker,
		insertChar,
		toggleDarkMode,
		cleanPastedHtml,
		openFindReplace,
		closeFindReplace,
		clearFindHighlights,
		highlightMatches,
		findNext,
		findPrev,
		replaceOne,
		replaceAll,
		updateFindStatus,
		execCmd,
		execCommandWithArg,
		updateToolbarState,
		restoreSelection,
		toggleSource,
		copyText,
		cutText,
		pasteText,
		openUrlBar,
		confirmUrl,
		showUrlError,
		insertImageFromUrl,
		closeUrlBar,
		clearAll,
		exportHTML,
		toggleEdit,
		toggleMarkdown,
		setToolbarDisabled,
		updateCounter,
		updateEditorActions,
		openShareModal,
		copyShareUrl,
		showGistSection,
		shareViaGist,
		restoreFromHash,
		restoreFromGist,
		newDocument,
		showSharedBanner,
		dismissSharedBanner,
		getHistory,
		setHistory,
		clearHistory,
		takeSnapshot,
		scheduleHistorySnapshot,
		relativeTime,
		snapshotPreviewText,
		openHistoryModal,
		renderHistoryList,
		restoreSnapshot,
		trackEvent,
		exportText,
		exportMarkdown,
		exportDocx,
		copyFormatted,
		copyHtml,
		showToast,
		setSaveStatus,
		showCloudHint,
		sanitizeHtml,
		loadFirebase,
		suggestLanguage,
		printDocument,
		signInWithGoogle,
		signOutUser,
		updateAccountUI,
		updateCloudButtons,
		deriveDefaultTitle,
		openCloudSaveModal,
		saveToCloud,
		openDocumentsModal,
		renderCloudDocRow,
		loadCloudDocument,
		deleteCloudDocument,
	};
}
