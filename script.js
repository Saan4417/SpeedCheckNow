const startBtn = document.getElementById('start-btn');
const downloadGauge = document.querySelector('.gauges .gauge:nth-child(1)');
const uploadGauge = document.querySelector('.gauges .gauge:nth-child(2)');
const pingResult = document.querySelector('.results .result-item:nth-child(1) span');
const jitterResult = document.querySelector('.results .result-item:nth-child(2) span');

const downloadValue = downloadGauge.querySelector('.gauge-cover span');
const uploadValue = uploadGauge.querySelector('.gauge-cover span');
const downloadFill = downloadGauge.querySelector('.gauge-fill');
const uploadFill = uploadGauge.querySelector('.gauge-fill');

// Using files from thinkbroadband for testing.
const smallTestFileUrl = "http://ipv4.download.thinkbroadband.com/5MB.zip";
const largeTestFileUrl = "http://ipv4.download.thinkbroadband.com/20MB.zip";

function showProgressMessage(msg) {
    console.log(msg);
}

function updateGauge(gaugeFill, value) {
    let speed = parseFloat(value);
    if (isNaN(speed)) speed = 0;
    // Cap at 1000 Mbps for visualization. The gauge is a semi-circle (0.5 turn).
    const rotation = Math.min(speed / 1000, 1) * 0.5;
    gaugeFill.style.transform = `rotate(${rotation}turn)`;
}

async function runPingTest() {
    const startTime = new Date().getTime();
    // We use a cache-busting query parameter to ensure a fresh request.
    const response = await fetch(smallTestFileUrl + `?t=${startTime}`);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    await response.blob();
    const endTime = new Date().getTime();
    return endTime - startTime;
}

async function measurePingAndJitter() {
    showProgressMessage("Testing ping and jitter...");
    pingResult.textContent = '...';
    jitterResult.textContent = '...';

    try {
        const pings = [];
        const numPings = 5; // Run 5 pings to calculate jitter
        for (let i = 0; i < numPings; i++) {
            const ping = await runPingTest();
            pings.push(ping);
        }

        const avgPing = pings.reduce((a, b) => a + b, 0) / pings.length;
        pingResult.textContent = Math.round(avgPing);

        // Calculate jitter (standard deviation of pings)
        const mean = avgPing;
        const squareDiffs = pings.map(value => {
            const diff = value - mean;
            return diff * diff;
        });
        const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / squareDiffs.length;
        const stdDev = Math.sqrt(avgSquareDiff);
        jitterResult.textContent = stdDev.toFixed(2);

    } catch (error) {
        showProgressMessage("Error during ping/jitter test: " + error);
        pingResult.textContent = "Error";
        jitterResult.textContent = "Error";
    }
}

async function measureDownloadSpeed() {
    showProgressMessage("Testing download speed...");
    downloadValue.textContent = '...';
    const startTime = new Date().getTime();
    try {
        const cacheBuster = `?t=${startTime}`;
        const response = await fetch(largeTestFileUrl + cacheBuster);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.blob();
        const endTime = new Date().getTime();

        const duration = (endTime - startTime) / 1000;
        if (duration < 0.1) {
            throw new Error("Measurement too short to be reliable.");
        }
        const bitsLoaded = data.size * 8;
        const speedBps = bitsLoaded / duration;
        const speedKbps = speedBps / 1024;
        const speedMbps = (speedKbps / 1024).toFixed(2);

        downloadValue.textContent = speedMbps;
        updateGauge(downloadFill, speedMbps);
    } catch (error) {
        showProgressMessage("Error during download test: " + error);
        downloadValue.textContent = "Error";
        updateGauge(downloadFill, 0);
    }
}

function resetUI() {
    downloadValue.textContent = '0.00';
    uploadValue.textContent = '0.00';
    pingResult.textContent = '-';
    jitterResult.textContent = '-';
    updateGauge(downloadFill, 0);
    updateGauge(uploadFill, 0);
    startBtn.disabled = false;
    startBtn.textContent = 'Start Test';
}

startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    startBtn.textContent = 'Testing...';

    resetUI(); // Reset to initial state, then start showing progress

    await measurePingAndJitter();
    await measureDownloadSpeed();

    // Mark upload as 'N/A' as it's not implemented
    uploadValue.textContent = 'N/A';

    startBtn.disabled = false;
    startBtn.textContent = 'Start Again';
});

// Set initial state on load
resetUI();
