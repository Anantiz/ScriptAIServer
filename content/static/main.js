// SPA State
let state = {
    sessionToken: localStorage.getItem('sessionToken') || null,
    userId: localStorage.getItem('userId') || null,
    sessionExpired: false
};

const API = {
    login: '/auth',
    logout: '/logout',
    generate: '/generate'
};

function setSession(token, userId) {
    state.sessionToken = token;
    state.userId = userId;
    localStorage.setItem('sessionToken', token);
    localStorage.setItem('userId', userId);
}

function clearSession() {
    state.sessionToken = null;
    state.userId = null;
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('userId');
}

// ----------- VIEWS --------------

function renderLoginView(errorMsg = '', expiredMsg = '') {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="container">
            <div class="header">
                <h1>🎬 Script Generator</h1>
                <p>Login to create engaging content with AI-powered script generation</p>
            </div>
            <div class="form-container">
                ${expiredMsg ? `<div class="session-expired">⚠️ ${expiredMsg}</div>` : ''}
                ${errorMsg ? `
                    <div class="error-container">
                        <h3>❌ Login Failed</h3>
                        <div class="error-message">${errorMsg}</div>
                    </div>
                ` : ''}
                <form id="loginForm">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="userId">User ID</label>
                            <input type="text" id="userId" name="userId" autocomplete="username" required>
                        </div>
                        <div class="form-group">
                            <label for="password">Password</label>
                            <input type="password" id="password" name="password" autocomplete="current-password" required>
                        </div>
                    </div>
                    <div class="submit-container">
                        <button type="submit" class="submit-btn">Login</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.getElementById('loginForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        const userId = document.getElementById('userId').value.trim();
        const password = document.getElementById('password').value;

        showLoading();

        try {
            const res = await fetch(API.login, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId, password })
            });

            if (!res.ok) {
                let msg = 'Invalid credentials.';
                try {
                    const data = await res.json();
                    msg = data.detail || msg;
                } catch {}
                renderLoginView(msg, '');
                return;
            }

            const data = await res.json();
            setSession(data.session_token, userId);
            renderScriptGenView();
        } catch (error) {
            renderLoginView('Network error. Please try again.', '');
        }
    });
}

function renderScriptGenView(errorMsg = '') {
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="container">
            <div class="header">
                <h1>🎬 Script Generator</h1>
                <p>Create engaging content with AI-powered script generation</p>
            </div>
            <div class="form-container">
                <button class="logout-btn" id="logoutBtn">Logout</button>
                ${state.sessionExpired ? `
                    <div class="session-expired">⚠️ Your session expired. Please log in again.</div>
                ` : ''}
                ${errorMsg ? `
                    <div class="error-container">
                        <h3>❌ ${state.sessionExpired ? 'Session Expired' : 'Generation Failed'}</h3>
                        <div class="error-message">${errorMsg}</div>
                    </div>
                ` : ''}
                <form id="scriptForm">
                    <div class="form-grid">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="generalTheme">General Theme *</label>
                                <input type="text" id="generalTheme" name="general_theme" placeholder="e.g., Technology, Health, Entertainment" required>
                            </div>
                            <div class="form-group">
                                <label for="subject">Subject *</label>
                                <input type="text" id="subject" name="subject" placeholder="e.g., Artificial Intelligence, Nutrition Tips" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Keywords</label>
                            <div class="tag-input-container">
                                <div class="tag-input">
                                    <input type="text" id="keywordInput" placeholder="Enter keyword and press Add">
                                    <button type="button" class="add-tag-btn" id="addKeywordBtn">Add</button>
                                </div>
                            </div>
                            <div id="keywordTags" class="tags-display"></div>
                        </div>
                        <div class="form-group">
                            <label>User Sources (URLs)</label>
                            <div class="tag-input-container">
                                <div class="tag-input">
                                    <input type="url" id="sourceInput" placeholder="Enter source URL and press Add">
                                    <button type="button" class="add-tag-btn" id="addSourceBtn">Add</button>
                                </div>
                            </div>
                            <div id="sourceTags" class="tags-display"></div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="stylePrompt">Style</label>
                                <select id="stylePrompt" name="style_prompt">
                                    <option value="ENTERTAINING">Entertaining</option>
                                    <option value="ENGAGING">Engaging</option>
                                    <option value="INFORMATIVE">Informative</option>
                                    <option value="BALANCED">Balanced</option>
                                    <option value="PERSUASIVE">Persuasive</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="targetAudience">Target Audience</label>
                                <select id="targetAudience" name="target_audience">
                                    <option value="GENERAL">General</option>
                                    <option value="TECHNICAL">Technical</option>
                                    <option value="BUSINESS">Business</option>
                                    <option value="CREATIVE">Creative</option>
                                    <option value="GAMING">Gaming</option>
                                    <option value="STUDENTS">Students</option>
                                    <option value="SCIENTIFIC">Scientific</option>
                                    <option value="POLARIZED">Polarized</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="targetDuration">Target Duration</label>
                            <select id="targetDuration" name="target_duration">
                                <option value="SHORT">Short (30 seconds)</option>
                                <option value="MEDIUM" selected>Medium (60 seconds)</option>
                                <option value="LONG">Long (120 seconds)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Style Platform</label>
                            <div class="checkbox-group">
                                <div class="checkbox-item">
                                    <input type="radio" id="tiktok" name="style_platform" value="TIKTOK">
                                    <label for="tiktok">TikTok</label>
                                </div>
                                <div class="checkbox-item">
                                    <input type="radio" id="youtube" name="style_platform" value="YOUTUBE_SHORTS" checked>
                                    <label for="youtube">YouTube Shorts</label>
                                </div>
                                <div class="checkbox-item">
                                    <input type="radio" id="instagram" name="style_platform" value="INSTAGRAM_REELS">
                                    <label for="instagram">Instagram Reels</label>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="submit-container">
                        <button type="submit" class="submit-btn">Generate Script</button>
                    </div>
                </form>
                <div id="responseContainer" class="response-container"></div>
            </div>
        </div>
    `;

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await logout();
    });

    // Tag logic
    let keywords = [];
    let userSources = [];

    function updateKeywordTags() {
        const container = document.getElementById('keywordTags');
        container.innerHTML = '';
        keywords.forEach((keyword, index) => {
            const tag = document.createElement('div');
            tag.className = 'tag';
            tag.innerHTML = `${keyword}<span class="remove" data-index="${index}">×</span>`;
            container.appendChild(tag);
        });
        container.querySelectorAll('.remove').forEach(el => {
            el.onclick = () => {
                keywords.splice(+el.dataset.index, 1);
                updateKeywordTags();
            };
        });
    }
    function updateSourceTags() {
        const container = document.getElementById('sourceTags');
        container.innerHTML = '';
        userSources.forEach((source, index) => {
            const tag = document.createElement('div');
            tag.className = 'tag';
            tag.innerHTML = `${source.length > 30 ? source.substring(0, 30) + '...' : source}<span class="remove" data-index="${index}">×</span>`;
            container.appendChild(tag);
        });
        container.querySelectorAll('.remove').forEach(el => {
            el.onclick = () => {
                userSources.splice(+el.dataset.index, 1);
                updateSourceTags();
            };
        });
    }

    document.getElementById('addKeywordBtn').onclick = () => {
        const val = document.getElementById('keywordInput').value.trim();
        if (val && !keywords.includes(val)) {
            keywords.push(val);
            updateKeywordTags();
            document.getElementById('keywordInput').value = '';
        }
    };
    document.getElementById('addSourceBtn').onclick = () => {
        const val = document.getElementById('sourceInput').value.trim();
        if (val && !userSources.includes(val)) {
            userSources.push(val);
            updateSourceTags();
            document.getElementById('sourceInput').value = '';
        }
    };

    document.getElementById('keywordInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('addKeywordBtn').click();
        }
    });
    document.getElementById('sourceInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('addSourceBtn').click();
        }
    });

    // Form submit
    document.getElementById('scriptForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        // Get style_platform
        const stylePlatformEl = document.querySelector('input[name="style_platform"]:checked');
        const style_platform = stylePlatformEl ? stylePlatformEl.value : 'YOUTUBE_SHORTS';

        // Data
        const formData = {
            general_theme: document.getElementById('generalTheme').value,
            subject: document.getElementById('subject').value,
            keywords,
            user_sources: userSources,
            style_prompt: document.getElementById('stylePrompt').value,
            style_platform, // send style_platform (was architecture)
            target_audience: document.getElementById('targetAudience').value,
            target_duration: document.getElementById('targetDuration').value
            // architecture is omitted here (backend now expects style_platform)
        };

        showLoading();

        try {
            const response = await fetch(API.generate, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + state.sessionToken
                },
                body: JSON.stringify(formData)
            });

            if (response.status === 401) {
                // Session expired
                state.sessionExpired = true;
                clearSession();
                renderLoginView('', 'Your session has expired. Please log in again.');
                return;
            }

            if (!response.ok) {
                let msg = 'Script generation failed. Please try again.';
                try {
                    const data = await response.json();
                    msg = data.detail || msg;
                } catch {}
                showError(msg);
                return;
            }

            const result = await response.json();
            if (result.success) {
                showSuccess(result);
            } else {
                showError('Script generation failed. Please try again.');
            }
        } catch (error) {
            showError('Network error. Please try again.');
        }
    });
}

// ----------- UI HELPERS --------------

function showLoading() {
    const responseContainer = document.getElementById('responseContainer');
    if (responseContainer) {
        responseContainer.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <div class="loading-text">Generating your script...</div>
                <div style="color: #999; font-size: 0.9rem; margin-top: 10px;">This may take a few minutes</div>
            </div>
        `;
        responseContainer.classList.add('show');
        responseContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

function showSuccess(result) {
    const responseContainer = document.getElementById('responseContainer');
    if (responseContainer) {
        const generatedDate = new Date(result.generated_at).toLocaleString();
        responseContainer.innerHTML = `
            <div class="script-result">
                <h3>✅ Script Generated Successfully!</h3>
                <div class="script-content">${result.script}</div>
                <div class="script-metadata">
                    <strong>Generated:</strong> ${generatedDate}<br>
                    <strong>User ID:</strong> ${result.user_id}
                </div>
            </div>
        `;
        responseContainer.classList.add('show');
        responseContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

function showError(errorMessage) {
    const responseContainer = document.getElementById('responseContainer');
    if (responseContainer) {
        responseContainer.innerHTML = `
            <div class="error-container">
                <h3>❌ Generation Failed</h3>
                <div class="error-message">${errorMessage}</div>
            </div>
        `;
        responseContainer.classList.add('show');
        responseContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

// ----------- LOGOUT --------------

async function logout() {
    try {
        await fetch(API.logout, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + state.sessionToken
            }
        });
    } catch (e) {}
    clearSession();
    renderLoginView('', 'You have been logged out.');
}

// ----------- INITIAL LOAD --------------

window.addEventListener('DOMContentLoaded', () => {
    if (state.sessionToken) {
        renderScriptGenView();
    } else {
        renderLoginView();
    }
});