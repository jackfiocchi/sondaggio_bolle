// Configurazione sondaggio
const sondaggioConfig = {
    title: "Scegli il giorno per lo spettacolo delle bolle!",
    options: ["Giovedì", "Venerdì", "Weekend", "Altro"],
    adminPassword: "GianniGianni98"
};

let currentUser = "";
let votes = JSON.parse(localStorage.getItem('sondaggioVotes')) || [];

// Genera un ID univoco per dispositivo
function getDeviceId() {
    let deviceId = localStorage.getItem('sondaggioDeviceId');
    
    if (!deviceId) {
        deviceId = 'device_' + Math.random().toString(36).substr(2, 9) + 
                  '_' + Date.now().toString(36);
        localStorage.setItem('sondaggioDeviceId', deviceId);
    }
    
    return deviceId;
}

// Step 1: Salva nome e mostra sondaggio - CORRETTO
function saveName() {
    const name = document.getElementById('userName').value.trim();
    if (name === "") {
        alert("Inserisci il tuo nome per votare!");
        return;
    }
    
    const deviceId = getDeviceId();
    
    // DEBUG: mostra deviceId in console (puoi rimuoverlo dopo)
    console.log("Device ID:", deviceId);
    
    // Controlla se questo dispositivo ha già votato
    const deviceAlreadyVoted = votes.find(vote => vote.deviceId === deviceId);
    if (deviceAlreadyVoted) {
        alert(`❌ HAI GIÀ VOTATO DA QUESTO DISPOSITIVO!\n\nNome utilizzato: ${deviceAlreadyVoted.user}\nData: ${deviceAlreadyVoted.timestamp}\n\nOgni dispositivo può votare una sola volta.`);
        document.getElementById('userName').value = "";
        document.getElementById('userName').focus();
        return;
    }
    
    // Controlla se il nome è già stato usato
    const nameAlreadyUsed = votes.find(vote => 
        vote.user.toLowerCase() === name.toLowerCase()
    );
    if (nameAlreadyUsed) {
        alert(`❌ IL NOME "${name}" È GIÀ STATO UTILIZZATO!\n\nOgni persona può votare una sola volta.`);
        document.getElementById('userName').value = "";
        document.getElementById('userName').focus();
        return;
    }
    
    // Se passa tutti i controlli, procede
    currentUser = name;
    showStep(2);
    setupSondaggio();
}

// Step 2: Setup sondaggio
function setupSondaggio() {
    const container = document.getElementById('optionsContainer');
    container.innerHTML = "";
    
    sondaggioConfig.options.forEach(option => {
        const div = document.createElement('div');
        div.className = 'option';
        div.innerHTML = `<strong>${option}</strong>`;
        div.onclick = () => vote(option);
        container.appendChild(div);
    });
}

// Step 3: Vota
function vote(selectedOption) {
    if (!confirm(`Confermi di votare: ${selectedOption}?`)) return;
    
    const deviceId = getDeviceId();
    
    // Salva voto con deviceId
    votes.push({
        user: currentUser,
        option: selectedOption,
        timestamp: new Date().toLocaleString('it-IT'),
        deviceId: deviceId
    });
    
    localStorage.setItem('sondaggioVotes', JSON.stringify(votes));
    showStep(3);
}

// Step 4: Mostra risultati (solo admin)
function viewResults() {
    const password = prompt("Inserisci la password organizzatore:");
    if (password !== sondaggioConfig.adminPassword) {
        alert("Password errata! Solo l'organizzatore può vedere i risultati.");
        return;
    }
    
    showStep(4);
    showResults();
}

function showResults() {
    const container = document.getElementById('resultsContainer');
    
    const stats = {};
    sondaggioConfig.options.forEach(opt => stats[opt] = 0);
    
    votes.forEach(vote => {
        stats[vote.option] = (stats[vote.option] || 0) + 1;
    });
    
    let html = `<h3>📊 Totale voti: ${votes.length}</h3>`;
    
    if (votes.length === 0) {
        html += "<p>📭 Nessun voto registrato</p>";
    } else {
        html += "<h4>Risultati per giorno:</h4>";
        for (const [option, count] of Object.entries(stats)) {
            const percentage = votes.length > 0 ? ((count / votes.length) * 100).toFixed(1) : 0;
            html += `<p><strong>${option}:</strong> ${count} voti (${percentage}%)</p>`;
        }
        
        html += "<h4>📝 Dettaglio votanti:</h4>";
        votes.forEach(vote => {
            html += `<p><strong>${vote.user}</strong> → ${vote.option} (${vote.timestamp})</p>`;
        });
        
        const uniqueDevices = [...new Set(votes.map(vote => vote.deviceId))];
        html += `<h4>📱 Dispositivi unici: ${uniqueDevices.length}</h4>`;
    }
    
    container.innerHTML = html;
}

// Azzera voti
function resetVotes() {
    const password = prompt("Inserisci la password organizzatore per azzerare i voti:");
    if (password !== sondaggioConfig.adminPassword) {
        alert("Password errata! Solo l'organizzatore può azzerare i voti.");
        return;
    }
    
    if (!confirm("⚠️ SEI SICURO DI VOLER CANCELLARE TUTTI I VOTI?\nQuesta operazione non può essere annullata!")) {
        return;
    }
    
    votes = [];
    localStorage.setItem('sondaggioVotes', JSON.stringify(votes));
    
    alert("✅ Tutti i voti sono stati cancellati!");
    showResults();
}

// Reset completo
function resetEverything() {
    const password = prompt("Inserisci la password organizzatore per il reset completo:");
    if (password !== sondaggioConfig.adminPassword) {
        alert("Password errata!");
        return;
    }
    
    if (!confirm("⚠️ RESET COMPLETO! Questo cancellerà TUTTO incluso l'ID dispositivo.\nSei sicuro?")) {
        return;
    }
    
    votes = [];
    localStorage.removeItem('sondaggioVotes');
    localStorage.removeItem('sondaggioDeviceId');
    
    alert("✅ Reset completo effettuato! Ora puoi votare di nuovo da questo dispositivo.");
    showResults();
}

// Export Excel
function exportToExcel() {
    if (votes.length === 0) {
        alert("Non ci sono voti da esportare!");
        return;
    }
    
    let csv = "Nome;Opzione Scelta;Data/Ora Voto;DeviceID\n";
    votes.forEach(vote => {
        csv += `${vote.user};${vote.option};${vote.timestamp};${vote.deviceId}\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'risultati_spettacolo_bolle.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    alert("File scaricato! Apri con Excel o Google Sheets.");
}

// Utility functions
function showStep(stepNumber) {
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active');
    });
    document.getElementById(`step${stepNumber}`).classList.add('active');
}

function resetPoll() {
    showStep(1);
    document.getElementById('userName').value = "";
}

function goToWelcome() {
    showStep(1);
    document.getElementById('userName').value = "";
}

// Inizializzazione
document.getElementById('userName').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') saveName();

});
