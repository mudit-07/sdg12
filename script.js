// ========================================
// SDG 12 + Pollution Tracker — script.js
// ========================================

// ── NAVBAR & SCROLL ──────────────────────
const navbar      = document.getElementById('navbar');
const navLinks    = document.querySelectorAll('.nav-link');
const mobileToggle= document.getElementById('mobileToggle');
const navMenu     = document.getElementById('navMenu');
const backToTop   = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
    backToTop.classList.toggle('visible', window.scrollY > 300);
    updateActiveNavLink();
}, { passive: true });

mobileToggle.addEventListener('click', () => navMenu.classList.toggle('active'));
navLinks.forEach(l => l.addEventListener('click', () => navMenu.classList.remove('active')));
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

function updateActiveNavLink() {
    const scrollPos = window.scrollY + 100;
    document.querySelectorAll('section[id]').forEach(sec => {
        if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
            navLinks.forEach(l => {
                l.classList.remove('active');
                if (l.getAttribute('href') === `#${sec.id}`) l.classList.add('active');
            });
        }
    });
}

// ── SCROLL REVEAL ────────────────────────
const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.section').forEach(s => observer.observe(s));

// ── SMOOTH SCROLL ────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
        e.preventDefault();
        const id = a.getAttribute('href');
        if (id === '#') return;
        const el = document.querySelector(id);
        if (el) window.scrollTo({ top: el.offsetTop - 70, behavior: 'smooth' });
    });
});

// ── CARD TILT ────────────────────────────
document.querySelectorAll('.problem-card, .highlight-card, .action-card').forEach(card => {
    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const rx = (e.clientY - r.top - r.height / 2) / 30;
        const ry = (r.width / 2 - (e.clientX - r.left)) / 30;
        card.style.transform = `perspective(1000px) rotateX(${-rx}deg) rotateY(${ry}deg) scale(1.02)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

// ══════════════════════════════════════════
//  POLLUTION TRACKER
// ══════════════════════════════════════════

let gaugeChartInstance = null;

const AQI_LEVELS = [
    { max: 100,  label: '😊 Good',      cls: 'status-good',      color: '#3fb950',
      tips: ['✅ Air quality is healthy — enjoy outdoor activities!',
             '🌿 Great day to open windows and let fresh air in.',
             '🚴 Perfect conditions for cycling or jogging.',
             '🌱 Plant trees in your area to keep the air clean.'],
      sdg: 'Good air quality reflects sustainable industrial practices and low emissions — a direct outcome of responsible production (SDG 12.4). Maintain it by supporting clean energy and reducing single-use plastics that contribute to pollution.' },

    { max: 150,  label: '😐 Moderate',  cls: 'status-moderate',  color: '#d29922',
      tips: ['⚠️ Sensitive groups (children, elderly) should limit outdoor time.',
             '🚗 Reduce vehicle use — consider public transport or carpooling.',
             '🏭 Support stricter emissions regulations in your area.',
             '🌬️ Use air purifiers indoors if possible.'],
      sdg: 'Moderate AQI often signals unsustainable production or transport emissions. SDG 12.6 urges companies to adopt responsible practices. You can help by choosing sustainable brands and reducing your personal carbon footprint.' },

    { max: 200,  label: '😷 Unhealthy', cls: 'status-unhealthy', color: '#e07b39',
      tips: ['🏠 Limit time outdoors, especially during peak hours.',
             '😷 Wear a high-quality mask (N95/KN95) if going outside.',
             '🪟 Keep windows closed; use air purifiers.',
             '🚫 Avoid strenuous outdoor exercise today.',
             '📢 Report local pollution sources to environmental authorities.'],
      sdg: 'Unhealthy AQI levels are a warning sign of unsustainable consumption and production. SDG 12 Target 12.4 calls for sound management of chemicals and waste. Push for corporate accountability and stronger environmental regulations.' },

    { max: Infinity, label: '☠️ Dangerous', cls: 'status-dangerous', color: '#f85149',
      tips: ['🚨 Stay indoors — this is a health emergency.',
             '😷 Wear an N95/P100 respirator if you must go outside.',
             '🏥 People with respiratory issues should consult a doctor.',
             '🚫 Do NOT exercise outdoors under any circumstances.',
             '📵 Seal gaps in doors and windows to block outdoor air.',
             '📢 Alert local authorities and community about the danger.'],
      sdg: 'Dangerous AQI is a direct consequence of failed sustainable production systems. SDG 12.4 & 12.5 demand urgent action: waste reduction, clean production, and circular economy adoption. Advocate loudly for systemic policy change.' }
];

function analyzeAir() {
    const aqiRaw  = document.getElementById('aqiInput').value.trim();
    const tempRaw = document.getElementById('tempInput').value.trim();
    const humRaw  = document.getElementById('humInput').value.trim();
    const co2Raw  = document.getElementById('co2Input').value.trim();

    // Validation
    if (!aqiRaw || !tempRaw || !humRaw) {
        shakeInputs();
        return;
    }

    const aqi  = parseFloat(aqiRaw);
    const temp = parseFloat(tempRaw);
    const hum  = parseFloat(humRaw);
    const co2  = co2Raw ? parseFloat(co2Raw) : null;

    if (isNaN(aqi) || isNaN(temp) || isNaN(hum) || aqi < 0 || aqi > 500 || hum < 0 || hum > 100) {
        shakeInputs();
        return;
    }

    const level = AQI_LEVELS.find(l => aqi <= l.max);

    // Show result panel
    const defaultEl  = document.getElementById('resultDefault');
    const contentEl  = document.getElementById('resultContent');
    const panel      = document.getElementById('resultPanel');

    defaultEl.style.display  = 'none';
    contentEl.style.display  = 'block';
    panel.classList.add('has-result');

    // Status badge
    const badge = document.getElementById('statusBadge');
    badge.className = `result-status-badge ${level.cls}`;
    badge.textContent = level.label;

    // Gauge chart
    drawGauge(aqi, level.color);
    document.getElementById('gaugeLabel').textContent = `AQI: ${aqi}`;

    // Metrics chips
    const metricsEl = document.getElementById('resultMetrics');
    const co2Display = co2 !== null ? `${co2} ppm` : 'N/A';
    metricsEl.innerHTML = `
        <div class="metric-chip"><div class="m-val">${temp}°C</div><div class="m-label">Temperature</div></div>
        <div class="metric-chip"><div class="m-val">${hum}%</div><div class="m-label">Humidity</div></div>
        <div class="metric-chip"><div class="m-val">${co2Display}</div><div class="m-label">CO₂</div></div>
    `;

    // Tips
    const tipsEl = document.getElementById('resultTips');
    const tipItems = level.tips.map(t => `<li>${t}</li>`).join('');
    tipsEl.innerHTML = `<h4>🛡️ Recommendations</h4><ul>${tipItems}</ul>`;

    // SDG connection
    document.getElementById('sdgConnection').textContent = level.sdg;
}

function drawGauge(aqi, activeColor) {
    const ctx = document.getElementById('gaugeChart').getContext('2d');

    if (gaugeChartInstance) {
        gaugeChartInstance.destroy();
    }

    const capped = Math.min(aqi, 300);
    const remaining = 300 - capped;

    gaugeChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            datasets: [{
                data: [capped, remaining],
                backgroundColor: [activeColor, '#e8f5e9'],
                borderWidth: 0,
                circumference: 180,
                rotation: -90
            }]
        },
        options: {
            responsive: false,
            cutout: '72%',
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            animation: { animateRotate: true, duration: 900, easing: 'easeInOutQuart' }
        }
    });
}

function shakeInputs() {
    ['aqiInput', 'tempInput', 'humInput'].forEach(id => {
        const el = document.getElementById(id);
        el.style.borderColor = '#f85149';
        el.style.animation = 'shake .4s ease';
        setTimeout(() => {
            el.style.animation = '';
            el.style.borderColor = '';
        }, 500);
    });
}

function clearTracker() {
    ['aqiInput', 'tempInput', 'humInput', 'co2Input'].forEach(id => {
        document.getElementById(id).value = '';
    });

    const defaultEl = document.getElementById('resultDefault');
    const contentEl = document.getElementById('resultContent');
    const panel     = document.getElementById('resultPanel');

    defaultEl.style.display = 'block';
    contentEl.style.display = 'none';
    panel.classList.remove('has-result');

    if (gaugeChartInstance) {
        gaugeChartInstance.destroy();
        gaugeChartInstance = null;
    }
}

// Allow Enter key to trigger analysis
['aqiInput', 'tempInput', 'humInput', 'co2Input'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
        if (e.key === 'Enter') analyzeAir();
    });
});

// Shake animation keyframes (injected dynamically)
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
    0%,100%{transform:translateX(0)}
    20%{transform:translateX(-6px)}
    40%{transform:translateX(6px)}
    60%{transform:translateX(-4px)}
    80%{transform:translateX(4px)}
}`;
document.head.appendChild(shakeStyle);

// ══════════════════════════════════════════
//  CHARTS
// ══════════════════════════════════════════

Chart.defaults.font.family = "'Poppins', sans-serif";
Chart.defaults.color = '#5D6D7E';

const cc = {
    green:  'rgba(107,191,89,.8)',
    blue:   'rgba(142,197,232,.8)',
    orange: 'rgba(244,162,97,.8)',
    yellow: 'rgba(255,183,77,.8)',
    red:    'rgba(231,76,60,.8)',
    purple: 'rgba(155,89,182,.8)',
    teal:   'rgba(26,188,156,.8)',
    pink:   'rgba(231,151,174,.8)'
};

const chartOpts = {
    anim: { duration: 2000, easing: 'easeInOutQuart' },
    tooltip: { backgroundColor: 'rgba(44,62,80,.9)', padding: 12, titleFont:{size:14}, bodyFont:{size:13}, cornerRadius: 8 },
    legend: { display: true, position: 'bottom', labels: { padding: 15, font: { size: 12 } } }
};

document.addEventListener('DOMContentLoaded', () => {
    createWasteBySectorChart();
    createFoodWasteChart();
    createConsumptionTrendChart();
    createPlasticWasteChart();
    createRecyclingRatesChart();
});

function createWasteBySectorChart() {
    const ctx = document.getElementById('wasteBySectr'); if (!ctx) return;
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Municipal','Industrial','Construction','Agricultural','Electronic','Medical'],
            datasets: [{ label: 'Annual Waste (Million Tonnes)', data: [2010,2500,1300,1200,54,85],
                backgroundColor: [cc.green,cc.blue,cc.orange,cc.yellow,cc.red,cc.purple],
                borderRadius: 8, borderWidth: 0 }]
        },
        options: { responsive:true, maintainAspectRatio:false, animation: chartOpts.anim,
            plugins: { legend: chartOpts.legend, tooltip: chartOpts.tooltip },
            scales: { y: { beginAtZero:true, grid:{color:'rgba(107,191,89,.1)'}, ticks:{callback:v=>v+'M'} }, x:{grid:{display:false}} } }
    });
}

function createFoodWasteChart() {
    const ctx = document.getElementById('foodWasteChart'); if (!ctx) return;
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Household','Food Service','Retail','Processing','Production'],
            datasets: [{ data:[570,244,118,126,210],
                backgroundColor:[cc.green,cc.blue,cc.orange,cc.yellow,cc.teal], borderWidth:0 }]
        },
        options: { responsive:true, maintainAspectRatio:false,
            animation:{animateRotate:true,animateScale:true,...chartOpts.anim},
            plugins: { legend: { position:'right', labels: { padding:15, font:{size:12},
                generateLabels: chart => {
                    const d = chart.data;
                    return d.labels.map((label,i)=>{
                        const v=d.datasets[0].data[i],t=d.datasets[0].data.reduce((a,b)=>a+b,0);
                        return { text:`${label}: ${((v/t)*100).toFixed(1)}%`,
                            fillStyle:d.datasets[0].backgroundColor[i], hidden:false, index:i };
                    });
                }}},
                tooltip: { ...chartOpts.tooltip, callbacks:{ label: c=>`${c.label}: ${c.parsed} million tonnes` } } } }
    });
}

function createConsumptionTrendChart() {
    const ctx = document.getElementById('consumptionTrendChart'); if (!ctx) return;
    new Chart(ctx, {
        type:'line',
        data:{
            labels:['2000','2003','2006','2009','2012','2015','2018','2021','2023'],
            datasets:[
                { label:'Global Material Consumption', data:[54,59,65,68,75,84,92,97,101],
                  borderColor:cc.green, backgroundColor:'rgba(107,191,89,.1)', borderWidth:3, fill:true,
                  tension:.4, pointRadius:5, pointHoverRadius:7,
                  pointBackgroundColor:cc.green, pointBorderColor:'#fff', pointBorderWidth:2 },
                { label:'Sustainable Threshold', data:[50,50,50,50,50,50,50,50,50],
                  borderColor:cc.red, borderWidth:2, borderDash:[10,5], fill:false, pointRadius:0 }
            ]
        },
        options:{ responsive:true, maintainAspectRatio:false, animation:chartOpts.anim,
            interaction:{intersect:false, mode:'index'},
            plugins:{ legend:{...chartOpts.legend, labels:{...chartOpts.legend.labels, usePointStyle:true}},
                tooltip:{...chartOpts.tooltip, callbacks:{label:c=>`${c.dataset.label}: ${c.parsed.y} billion tonnes`}} },
            scales:{ y:{beginAtZero:true,grid:{color:'rgba(107,191,89,.1)'},ticks:{callback:v=>v+'B'}}, x:{grid:{display:false}} } }
    });
}

function createPlasticWasteChart() {
    const ctx = document.getElementById('plasticWasteChart'); if (!ctx) return;
    new Chart(ctx, {
        type:'bar',
        data:{
            labels:['Packaging','Textiles','Consumer Products','Transportation','Building','Electronics'],
            datasets:[{ label:'Annual Plastic Waste (Million Tonnes)', data:[146,42,37,19,16,13],
                backgroundColor:[cc.blue,cc.green,cc.orange,cc.yellow,cc.teal,cc.purple],
                borderRadius:8, borderWidth:0 }]
        },
        options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false, animation:chartOpts.anim,
            plugins:{legend:chartOpts.legend, tooltip:chartOpts.tooltip},
            scales:{ x:{beginAtZero:true,grid:{color:'rgba(107,191,89,.1)'}}, y:{grid:{display:false}} } }
    });
}

function createRecyclingRatesChart() {
    const ctx = document.getElementById('recyclingRatesChart'); if (!ctx) return;
    new Chart(ctx, {
        type:'bar',
        data:{
            labels:['Paper','Steel','Aluminum','Glass','Plastic','E-Waste','Textiles','Food Waste'],
            datasets:[
                { label:'Current Recycling Rate (%)', data:[66,70,50,27,9,20,15,5],
                  backgroundColor:cc.green, borderRadius:8 },
                { label:'Target Rate (%)', data:[80,85,75,60,50,50,40,30],
                  backgroundColor:cc.blue, borderRadius:8 }
            ]
        },
        options:{ responsive:true, maintainAspectRatio:false, animation:chartOpts.anim,
            plugins:{ legend:{...chartOpts.legend, labels:{...chartOpts.legend.labels, usePointStyle:true}},
                tooltip:{...chartOpts.tooltip, callbacks:{label:c=>`${c.dataset.label}: ${c.parsed.y}%`}} },
            scales:{ y:{beginAtZero:true,max:100,grid:{color:'rgba(107,191,89,.1)'},ticks:{callback:v=>v+'%'}}, x:{grid:{display:false}} } }
    });
}

// ── COUNTER ANIMATION ────────────────────
function animateCounter(el, target, duration = 2000) {
    let start = 0;
    const inc = target / (duration / 16);
    const fmt = n => {
        if (n >= 1e9)  return (n/1e9).toFixed(1)+'B';
        if (n >= 1e6)  return (n/1e6).toFixed(1)+'M';
        if (n >= 1e3)  return (n/1e3).toFixed(1)+'K';
        return Math.floor(n).toString();
    };
    const t = setInterval(() => {
        start += inc;
        if (start >= target) { el.textContent = fmt(target); clearInterval(t); }
        else el.textContent = fmt(start);
    }, 16);
}

const statObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        ['.stat-number', '.calc-number'].forEach(sel => {
            const el = entry.target.querySelector(sel);
            if (el && !el.classList.contains('animated')) {
                const n = parseInt(el.textContent.replace(/[^0-9]/g, ''));
                if (!isNaN(n)) { el.classList.add('animated'); animateCounter(el, n); }
            }
        });
    });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-item, .calc-stat').forEach(i => statObserver.observe(i));

// ── IMAGE LAZY LOAD ──────────────────────
const imgObserver = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('loaded'); imgObserver.unobserve(e.target); } });
});
document.querySelectorAll('img[loading="lazy"]').forEach(img => imgObserver.observe(img));

window.addEventListener('load', () => { document.body.classList.add('loaded'); });
