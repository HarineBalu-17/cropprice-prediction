// District Coordinates Mapping
const districtCoordinates = {
    1: { lat: 21.1458, lng: 79.0882, name: "Nagpur Mandi" },
    2: { lat: 19.0760, lng: 72.8777, name: "Mumbai Mandi" },
    3: { lat: 18.5204, lng: 73.8567, name: "Pune Mandi" },
    4: { lat: 19.9975, lng: 73.7898, name: "Nashik Mandi" },
    5: { lat: 19.2183, lng: 72.9781, name: "Thane Mandi" }
};

const cropNames = {
    1: "Rice",
    2: "Wheat",
    3: "Maize",
    4: "Cotton",
    5: "Sugarcane"
};

const monthNames = {
    1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June",
    7: "July", 8: "August", 9: "September", 10: "October", 11: "November", 12: "December"
};

let map = null;
let mapMarkers = [];

document.addEventListener("DOMContentLoaded", () => {
    // 1. Check Authentication State
    checkAuthState();

    // 2. Setup Login/Register Screen Toggles
    document.getElementById("tab-login-btn").addEventListener("click", () => {
        toggleAuthTabs("login");
    });
    document.getElementById("tab-register-btn").addEventListener("click", () => {
        toggleAuthTabs("register");
    });

    // 3. Auth Form Handlers
    document.getElementById("login-form").addEventListener("submit", handleLogin);
    document.getElementById("register-form").addEventListener("submit", handleRegister);
    document.getElementById("logout-btn").addEventListener("click", handleLogout);

    // 4. Sidebar Navigation Panel Switching
    document.querySelectorAll(".menu-item").forEach(item => {
        item.addEventListener("click", (e) => {
            const menuItem = e.currentTarget;
            const targetPanel = menuItem.getAttribute("data-target");
            switchPanel(targetPanel);
            
            document.querySelectorAll(".menu-item").forEach(i => i.classList.remove("active"));
            menuItem.classList.add("active");
        });
    });

    // 5. Live Clock Update
    setInterval(() => {
        const timeElement = document.getElementById("live-time");
        if (timeElement) {
            const date = new Date();
            timeElement.innerHTML = `<i class="fa-solid fa-calendar-day"></i> ${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
        }
    }, 1000);

    // 6. Predict Button Click Handler
    document.getElementById("predict-btn").addEventListener("click", runPrediction);

    // 7. Smart Advisor Question Handlers
    document.querySelectorAll(".question-card").forEach(card => {
        card.addEventListener("click", (e) => {
            const questionType = e.currentTarget.getAttribute("data-question");
            runSmartAdvisory(questionType);
        });
    });

    // 8. Crop Diversification Plan Button Click
    document.getElementById("plan-btn").addEventListener("click", runLandPlanning);
});

// Authentication States
function checkAuthState() {
    const userId = localStorage.getItem("user_id");
    const name = localStorage.getItem("name");
    
    if (userId) {
        document.getElementById("auth-screen").classList.add("hidden");
        document.getElementById("app-container").classList.remove("hidden");
        document.getElementById("user-display-name").innerText = name;
        
        // Initialize map
        initGISMap();
        
        // Load initial dashboard metrics & history
        switchPanel("overview");
    } else {
        document.getElementById("auth-screen").classList.remove("hidden");
        document.getElementById("app-container").classList.add("hidden");
    }
}

function toggleAuthTabs(mode) {
    const loginBtn = document.getElementById("tab-login-btn");
    const registerBtn = document.getElementById("tab-register-btn");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    if (mode === "login") {
        loginBtn.classList.add("active");
        registerBtn.classList.remove("active");
        loginForm.classList.add("active");
        registerForm.classList.remove("active");
    } else {
        loginBtn.classList.remove("active");
        registerBtn.classList.add("active");
        loginForm.classList.remove("active");
        registerForm.classList.add("active");
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById("login-username").value;
    const password = document.getElementById("login-password").value;

    try {
        const response = await fetch("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem("user_id", data.user.id);
            localStorage.setItem("username", data.user.username);
            localStorage.setItem("name", data.user.name);
            checkAuthState();
        } else {
            alert(data.error || "Login failed");
        }
    } catch (err) {
        console.error(err);
        alert("Server error connecting to database");
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById("register-name").value;
    const username = document.getElementById("register-username").value;
    const password = document.getElementById("register-password").value;

    try {
        const response = await fetch("/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password, name })
        });
        const data = await response.json();
        if (response.ok) {
            alert("Farmer registration successful! Please login.");
            toggleAuthTabs("login");
            document.getElementById("login-username").value = username;
        } else {
            alert(data.error || "Registration failed");
        }
    } catch (err) {
        console.error(err);
        alert("Server error connecting to database");
    }
}

function handleLogout() {
    localStorage.clear();
    if (map) {
        map.remove();
        map = null;
    }
    checkAuthState();
}

// Panel Switching Router
function switchPanel(panelId) {
    document.querySelectorAll(".app-panel").forEach(p => p.classList.remove("active"));
    const activePanel = document.getElementById(`${panelId}-panel`);
    if (activePanel) {
        activePanel.classList.add("active");
    }

    const titleEl = document.getElementById("panel-title");
    const subTitleEl = document.getElementById("panel-subtitle");

    if (panelId === "overview") {
        titleEl.innerText = "Dashboard Overview";
        subTitleEl.innerText = "Agri ML pricing, weather indexes and system overview";
        loadOverviewMetrics();
    } else if (panelId === "predictor") {
        titleEl.innerText = "Price Predictor & GIS Mandi Visualizer";
        subTitleEl.innerText = "Select crops and run models to view mandi outputs on Map";
        setTimeout(() => {
            if (map) map.invalidateSize();
        }, 100);
    } else if (panelId === "advisor") {
        titleEl.innerText = "Smart Farm Advisory";
        subTitleEl.innerText = "Ask questions and receive instant crop and market decisions";
    } else if (panelId === "planner") {
        titleEl.innerText = "Farmland Diversification Planner";
        subTitleEl.innerText = "Optimal distribution formulas to mitigate risk and increase profits";
    } else if (panelId === "history") {
        titleEl.innerText = "User Prediction History Logs";
        subTitleEl.innerText = "A tabular compilation of all predictions generated under this account";
        loadHistoryLogs();
    }
}

// GIS Leaflet Map Implementation
function initGISMap() {
    if (map) return;
    
    // Centered around Maharashtra/Central India coordinates
    map = L.map('map').setView([19.7515, 75.7139], 6);
    
    // Apply clean OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Initial markers for connected mandis
    resetMapMarkers();
}

function resetMapMarkers() {
    if (!map) return;
    
    // Clear existing markers
    mapMarkers.forEach(m => map.removeLayer(m));
    mapMarkers = [];

    // Add standard mandi markers
    Object.keys(districtCoordinates).forEach(key => {
        const item = districtCoordinates[key];
        const marker = L.marker([item.lat, item.lng]).addTo(map)
            .bindPopup(`<b>${item.name}</b><br>Location coordinates: ${item.lat}, ${item.lng}`);
        mapMarkers.push(marker);
    });
}

// Overview Panel Metrics
async function loadOverviewMetrics() {
    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    try {
        const response = await fetch(`/history?user_id=${userId}`);
        const data = await response.json();
        
        if (response.ok) {
            const count = data.history.length;
            const statusCard = document.querySelectorAll(".metric-val");
            if (statusCard && statusCard[2]) {
                statusCard[2].innerText = `${count} Logged Tasks`;
            }
        }
    } catch (e) {
        console.error(e);
    }

    // Default Weather Widget Updates
    updateDashboardWeather(3, 6); // Pune Mandi in June
}

function updateDashboardWeather(districtId, monthId) {
    // Basic local calculation mimicking backend lookup for client display
    const base_temp = { 1: 28, 2: 27, 3: 24, 4: 22, 5: 27 };
    const base_rain = { 1: 80, 2: 180, 3: 60, 4: 40, 5: 150 };
    const temp_offset = [0, 1, 3, 6, 8, 5, 2, 1, 0, -1, -2, -3];
    const rain_offset = [5, 5, 10, 15, 30, 180, 280, 240, 120, 40, 10, 5];

    const temp = base_temp[districtId] + temp_offset[monthId - 1];
    const rain = base_rain[districtId] * (rain_offset[monthId - 1] / 100.0);

    const tempEl = document.getElementById("dash-weather-temp");
    const rainEl = document.getElementById("dash-weather-rain");
    
    if (tempEl && rainEl) {
        tempEl.innerText = `${temp.toFixed(1)}°C`;
        rainEl.innerText = `${rain.toFixed(1)} mm`;
    }
}

// Predictor Module Execution
async function runPrediction() {
    const userId = localStorage.getItem("user_id");
    const crop = document.getElementById("crop").value;
    const month = document.getElementById("month").value;
    const district = document.getElementById("district").value;
    const quantity = document.getElementById("quantity").value;
    const algorithm = document.getElementById("algorithm").value;

    if (!quantity || quantity <= 0) {
        alert("Please enter a valid selling quantity!");
        return;
    }

    const payload = {
        user_id: userId,
        crop: parseInt(crop),
        month: parseInt(month),
        district: parseInt(district),
        quantity: parseFloat(quantity),
        algorithm: algorithm
    };

    try {
        const response = await fetch("/predict", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (response.ok) {
            displayPredictionResults(data);
        } else {
            alert(data.error || "Prediction failed");
        }
    } catch (e) {
        console.error(e);
        alert("Prediction server failed to respond");
    }
}

function displayPredictionResults(data) {
    document.getElementById("predictor-placeholder").classList.add("hidden");
    document.getElementById("predictor-results").classList.remove("hidden");

    // Display prediction metrics
    document.getElementById("res-predicted-price").innerText = `₹${data.predicted_price.toFixed(2)} / kg`;
    document.getElementById("res-estimated-profit").innerText = `₹${data.estimated_profit.toLocaleString()}`;

    // Display recommendation metrics
    document.getElementById("rec-mandi-name").innerText = data.recommendation.mandi_name;
    document.getElementById("rec-price").innerText = `₹${data.recommendation.price.toFixed(2)}/kg`;
    document.getElementById("rec-estimated-profit").innerText = `₹${data.recommendation.estimated_profit.toLocaleString()}`;

    // Build mandi comparisons list
    const compList = document.getElementById("mandi-comparison-list");
    compList.innerHTML = "";
    
    data.mandi_comparisons.forEach(item => {
        const li = document.createElement("li");
        li.className = "comparison-item";
        if (item.mandi_name === data.recommendation.mandi_name) {
            li.className += " recommended-highlight";
        }
        li.innerHTML = `
            <span>${item.mandi_name}</span>
            <strong>₹${item.predicted_price.toFixed(2)} / kg</strong>
        `;
        compList.appendChild(li);
    });

    // Update GIS Map Layer Markers
    updateGISMapMarkers(data);
}

function updateGISMapMarkers(data) {
    if (!map) return;

    // Clear existing markers
    mapMarkers.forEach(m => map.removeLayer(m));
    mapMarkers = [];

    let recommendedCoords = null;

    data.mandi_comparisons.forEach(item => {
        const coords = districtCoordinates[item.district_id];
        if (!coords) return;

        const isRecommended = (item.mandi_name === data.recommendation.mandi_name);
        const isSelected = (item.mandi_name === data.selected_mandi);

        // Styling custom colored marker pins
        let markerColor = "blue";
        if (isRecommended) {
            markerColor = "green";
            recommendedCoords = [coords.lat, coords.lng];
        } else if (isSelected) {
            markerColor = "red";
        }

        const markerHtml = `
            <div style="
                background-color: ${markerColor}; 
                width: 24px; 
                height: 24px; 
                border-radius: 50% 50% 50% 0; 
                transform: rotate(-45deg); 
                border: 2px solid white;
                box-shadow: 0 4px 10px rgba(0,0,0,0.5);
                display: flex;
                justify-content: center;
                align-items: center;">
                <div style="background-color: white; width: 8px; height: 8px; border-radius: 50%;"></div>
            </div>`;

        const customIcon = L.divIcon({
            html: markerHtml,
            iconSize: [24, 24],
            iconAnchor: [12, 24],
            popupAnchor: [0, -20],
            className: "custom-mandi-pin"
        });

        const marker = L.marker([coords.lat, coords.lng], { icon: customIcon }).addTo(map)
            .bindPopup(`
                <div style="color: black; font-family: sans-serif;">
                    <b>${item.mandi_name}</b><br>
                    Predicted Price: <b>₹${item.predicted_price.toFixed(2)}/kg</b><br>
                    Est. Profit: <b>₹${(item.predicted_price * data.quantity).toLocaleString()}</b>
                    ${isRecommended ? '<br><span style="color:green;font-weight:bold;">★ Recommended Best Market</span>' : ''}
                    ${isSelected ? '<br><span style="color:red;font-weight:bold;">Selected Location</span>' : ''}
                </div>
            `);

        mapMarkers.push(marker);

        if (isSelected && !isRecommended) {
            marker.openPopup();
        }
    });

    // Open popup for recommended mandi and pan view
    if (recommendedCoords) {
        map.setView(recommendedCoords, 7);
        mapMarkers.find(m => m.getLatLng().lat === recommendedCoords[0]).openPopup();
    }
}

// Smart Advisor Module Q&A Recommendations
async function runSmartAdvisory(questionType) {
    const cropVal = parseInt(document.getElementById("crop").value);
    const monthVal = parseInt(document.getElementById("month").value);
    const districtVal = parseInt(document.getElementById("district").value);
    
    const cropName = cropNames[cropVal];
    const monthName = monthNames[monthVal];
    const districtName = Object.keys(districtCoordinates)
        .map(k => districtCoordinates[k])
        .find(d => d.name.includes(districtCoordinates[districtVal].name)).name.replace(" Mandi", "");

    document.getElementById("advisor-placeholder").classList.add("hidden");
    const resultsBox = document.getElementById("advisor-results");
    resultsBox.classList.remove("hidden");

    const titleEl = document.getElementById("advisor-query-title");
    const textEl = document.getElementById("advisor-text");

    // Fetch predictions dynamically for comparative advice
    titleEl.innerText = "Analyzing Market Valuations...";
    textEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-gold"></i> Simulating seasonal trends and regional yields...`;

    try {
        if (questionType === "crop") {
            titleEl.innerText = "AI Advice: Which crop should I grow?";
            
            // Fetch predictions for all 5 crops for the current district & month
            const fetches = Object.keys(cropNames).map(async (cId) => {
                const res = await fetch("/predict", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ crop: parseInt(cId), month: monthVal, district: districtVal, quantity: 100 })
                });
                return res.json();
            });
            const results = await Promise.all(fetches);
            
            // Sort by predicted price
            results.sort((a, b) => b.predicted_price - a.predicted_price);
            const best = results[0];
            const runnerUp = results[1];

            textEl.innerHTML = `
                💡 Based on ML forecasts for <b>${districtName}</b> in <b>${monthName}</b>:<br><br>
                🌾 Recommend planting: <strong class="text-green">${best.crop}</strong><br>
                💰 Foretasted Price: <strong class="text-gold">₹${best.predicted_price.toFixed(2)} / kg</strong><br>
                ⚡ Alternative Option: <b>${runnerUp.crop}</b> (expected ₹${runnerUp.predicted_price.toFixed(2)}/kg).<br><br>
                <i>Farming Advisory Note: Ensure soil pH and water irrigation channels align with ${best.crop} requirements for optimal harvest.</i>
            `;
        } 
        else if (questionType === "time") {
            titleEl.innerText = "AI Advice: When should I sell?";
            
            // Fetch predictions for current crop & district across all 12 months
            // We can fetch a few key months to save time (e.g. current month, current+3, current+6, current+9)
            const targetMonths = [monthVal, ((monthVal + 2) % 12) + 1, ((monthVal + 5) % 12) + 1, ((monthVal + 8) % 12) + 1];
            const fetches = targetMonths.map(async (mId) => {
                const res = await fetch("/predict", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ crop: cropVal, month: mId, district: districtVal, quantity: 100 })
                });
                return res.json();
            });
            const results = await Promise.all(fetches);
            results.sort((a, b) => b.predicted_price - a.predicted_price);
            
            const best = results[0];

            textEl.innerHTML = `
                📅 Based on seasonality projections for <b>${cropName}</b> in <b>${districtName}</b>:<br><br>
                🥇 Most Profitable Month: <strong class="text-green">${best.month}</strong><br>
                💰 Forecasted Price: <strong class="text-gold">₹${best.predicted_price.toFixed(2)} / kg</strong><br>
                📈 Current price in ${monthName} is estimated at <b>₹${results.find(r => r.month === monthName).predicted_price.toFixed(2)}/kg</b>.<br><br>
                <i>Advisory: Selling in ${best.month} will maximize margins. If harvesting early, consider warehouse cold-storage to buffer this timeframe.</i>
            `;
        } 
        else if (questionType === "market") {
            titleEl.innerText = "AI Advice: Which market should I choose?";
            
            const res = await fetch("/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ crop: cropVal, month: monthVal, district: districtVal, quantity: 100 })
            });
            const data = await res.json();

            textEl.innerHTML = `
                🛒 Location optimization complete for <b>${cropName}</b> in <b>${monthName}</b>:<br><br>
                🏢 Recommended Mandi: <strong class="text-gold">${data.recommendation.mandi_name}</strong><br>
                💰 Max Price: <strong class="text-green">₹${data.recommendation.price.toFixed(2)} / kg</strong><br>
                📍 Difference: Selling at ${data.recommendation.mandi_name} instead of your local mandi (${data.selected_mandi}) increases price yields by <strong class="text-gold">₹${(data.recommendation.price - data.predicted_price).toFixed(2)} / kg</strong>.<br><br>
                <i>Advisory: We recommend arranging regional logistics to transport products to the recommended Mandi center.</i>
            `;
        } 
        else if (questionType === "store") {
            titleEl.innerText = "AI Advice: Should I store or sell now?";
            
            const nextMonthId = (monthVal % 12) + 1;
            const twoMonthsLaterId = ((monthVal + 1) % 12) + 1;
            
            const fetches = [monthVal, nextMonthId, twoMonthsLaterId].map(async (mId) => {
                const res = await fetch("/predict", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ crop: cropVal, month: mId, district: districtVal, quantity: 100 })
                });
                return res.json();
            });
            
            const [currentData, nextData, futureData] = await Promise.all(fetches);
            const currentP = currentData.predicted_price;
            const futureP = Math.max(nextData.predicted_price, futureData.predicted_price);
            const futureMonth = nextData.predicted_price > futureData.predicted_price ? nextData.month : futureData.month;
            
            const priceIncrease = futureP - currentP;
            const pctIncrease = (priceIncrease / currentP) * 100;

            if (pctIncrease > 12) {
                textEl.innerHTML = `
                    🏢 Storage Decision: <strong class="text-green">STORE THE CROP</strong><br><br>
                    📈 Expected Price Trend: prices are forecasted to rise by <strong class="text-green">${pctIncrease.toFixed(1)}%</strong> from ₹${currentP.toFixed(2)}/kg now to <strong class="text-gold">₹${futureP.toFixed(2)}/kg</strong> in <b>${futureMonth}</b>.<br><br>
                    <i>Recommendation: Store the harvest in a dry, pest-controlled warehouse and prepare sales contracts for ${futureMonth} instead.</i>
                `;
            } else {
                textEl.innerHTML = `
                    💰 Storage Decision: <strong class="text-gold">SELL NOW</strong><br><br>
                    📉 Price Trend: prices are forecasted to remain flat or drop. Current price: <b>₹${currentP.toFixed(2)}/kg</b>. Next 2 months max price: <b>₹${futureP.toFixed(2)}/kg</b> (Difference: ${pctIncrease.toFixed(1)}%).<br><br>
                    <i>Recommendation: Storage fees and moisture weight loss risks outweigh future gains. Dispose of stock in the current market window immediately.</i>
                `;
            }
        }
    } catch (err) {
        console.error(err);
        textEl.innerHTML = `<span class="text-red">Error executing AI smart advice logic. Make sure backend is active.</span>`;
    }
}

// Crop Diversification Planner Land Allocations
function runLandPlanning() {
    const size = parseFloat(document.getElementById("land-size").value);

    if (!size || size <= 0) {
        alert("Please enter a valid land size in acres!");
        return;
    }

    document.getElementById("planner-placeholder").classList.add("hidden");
    document.getElementById("planner-results").classList.remove("hidden");

    document.getElementById("res-land-size").innerText = size;

    // Allocation percentages (Sugarcane 36%, Rice 34%, Cotton 30%)
    const sugarcaneAcres = (size * 0.36).toFixed(2);
    const riceAcres = (size * 0.34).toFixed(2);
    const cottonAcres = (size * 0.30).toFixed(2);

    // Dynamic estimations (Profit margins per acre)
    const sugarcaneProfit = Math.round(size * 0.36 * 145000);
    const riceProfit = Math.round(size * 0.34 * 65000);
    const cottonProfit = Math.round(size * 0.30 * 95000);

    const totalProfit = sugarcaneProfit + riceProfit + cottonProfit;

    const detailsEl = document.getElementById("allocation-details");
    detailsEl.innerHTML = `
        <div class="alloc-item">
            <div class="alloc-label-row">
                <span>🎋 Sugarcane (36%)</span>
                <span>${sugarcaneAcres} Acres</span>
            </div>
            <div class="alloc-progress-container">
                <div class="alloc-progress-bar" style="width: 36%"></div>
            </div>
            <div class="alloc-desc-row">
                <span>High Yield / Long Cycle</span>
                <span>Est. Net Profit: ₹${sugarcaneProfit.toLocaleString()}</span>
            </div>
        </div>

        <div class="alloc-item">
            <div class="alloc-label-row">
                <span>🌾 Rice (34%)</span>
                <span>${riceAcres} Acres</span>
            </div>
            <div class="alloc-progress-container">
                <div class="alloc-progress-bar" style="width: 34%"></div>
            </div>
            <div class="alloc-desc-row">
                <span>Wet Crop / Fast Harvest</span>
                <span>Est. Net Profit: ₹${riceProfit.toLocaleString()}</span>
            </div>
        </div>

        <div class="alloc-item">
            <div class="alloc-label-row">
                <span>🌱 Cotton (30%)</span>
                <span>${cottonAcres} Acres</span>
            </div>
            <div class="alloc-progress-container">
                <div class="alloc-progress-bar" style="width: 30%"></div>
            </div>
            <div class="alloc-desc-row">
                <span>Low Water Requirement</span>
                <span>Est. Net Profit: ₹${cottonProfit.toLocaleString()}</span>
            </div>
        </div>

        <div class="result-highlight glass border-green margin-top">
            <div class="highlight-label">Optimized Total Expected Profit</div>
            <div class="highlight-val" style="color: var(--color-green-light)">₹${totalProfit.toLocaleString()}</div>
            <p style="font-size:0.85em;color:var(--text-secondary);">By distributing land, you buffer market drops in any single crop category.</p>
        </div>
    `;
}

// Load Prediction Logs (History Table)
async function loadHistoryLogs() {
    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    const tableBody = document.getElementById("history-table-body");
    tableBody.innerHTML = `
        <tr>
            <td colspan="9" class="text-center">
                <i class="fa-solid fa-spinner fa-spin text-gold"></i> Fetching histories...
            </td>
        </tr>
    `;

    try {
        const response = await fetch(`/history?user_id=${userId}`);
        const data = await response.json();
        
        if (response.ok) {
            tableBody.innerHTML = "";
            
            if (data.history.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="9" class="text-center">No predictions logged yet. Run a prediction to see history.</td></tr>`;
                return;
            }

            data.history.forEach(row => {
                const date = new Date(row.timestamp);
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${date.toLocaleDateString()} ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                    <td><b>${row.crop}</b></td>
                    <td>${row.month}</td>
                    <td>${row.quantity} kg</td>
                    <td>${row.district}</td>
                    <td>₹${row.predicted_price.toFixed(2)}</td>
                    <td><strong class="text-green">${row.best_mandi}</strong></td>
                    <td><strong>₹${row.estimated_profit.toLocaleString()}</strong></td>
                    <td><span class="badge" style="padding: 4px 8px; font-size:0.75em; background:rgba(0,0,0,0.3);">${row.algorithm}</span></td>
                `;
                tableBody.appendChild(tr);
            });
        } else {
            tableBody.innerHTML = `<tr><td colspan="9" class="text-center text-red">Failed to load history: ${data.error}</td></tr>`;
        }
    } catch (e) {
        console.error(e);
        tableBody.innerHTML = `<tr><td colspan="9" class="text-center text-red">Server error connecting to database</td></tr>`;
    }
}
