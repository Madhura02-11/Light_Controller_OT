let controllerUrl = "";
let connected = false;

// Get dynamic controller IP and port
//get the ip address and port from the user and combine them into one url
function getUrl() {

    const ip = document.getElementById("ip").value.trim();
    const port = document.getElementById("port").value.trim();

    if (!ip || !port) {
        throw new Error("Enter IP address and port");
    }

    if (
        !/^[a-zA-Z0-9.-]+$/.test(ip) ||
        !/^\d+$/.test(port) ||
        Number(port) < 1 ||
        Number(port) > 65535
    ) {
        throw new Error("Invalid IP/host or port");
    }

    return `http://${ip}:${port}`;
}

// Common API function
//Sends HTTP request from website to controller 
async function api(endpoint, method = "GET", data = null) {

    const options = {
        method: method
    };

    if (data !== null) {
        options.headers = {
            "Content-Type": "application/json"
        };

        options.body = JSON.stringify(data);
    }

    const response = await fetch(
        controllerUrl + endpoint,
        options
    );

    if (!response.ok) {
        throw new Error("HTTP error: " + response.status);
    }

    return response.json();
}

// Connect to controller
//Connect your website to your controller by using ip address and port enter by user 
async function connectController() {

    const status = document.getElementById("connectionStatus");

    try {

        controllerUrl = getUrl();

        status.textContent = "Connecting...";

        await loadLights();

        connected = true;

        status.textContent = "Connected: " + controllerUrl;
        status.style.color = "#4ade80";

    } catch (error) {

        connected = false;

        status.textContent = "Connection failed: " + error.message;
        status.style.color = "#f87171";
    }
}


async function loadLights() {

    const data = await api("/api/lights");

    const lights = [];

    for (let i = 1; i <= 8; i++) {
        if (typeof data["light" + i] !== "boolean") {
            throw new Error("Invalid lights response");
        }
        lights.push({
            id: i,
            name: "Light " + i,
            state: data["light" + i]
        });
    }

    renderLights(lights);
}

// Display lights dynamically
//takes the light informtion received from the controller and dynamically creates light card with their names,
//currect status and ON AND OFF buttons on the web 
function renderLights(lights) {

    const container = document.getElementById("lightsContainer");

    container.innerHTML = "";

    lights.forEach(light => {

        const id = light.id;

        const isOn =
            light.state === true ||
            light.state === "ON" ||
            light.state === 1;

        const card = document.createElement("div");
        card.className = "light";

        const title = document.createElement("h3");
        title.textContent = light.name || `Light ${id}`;

        const state = document.createElement("div");
        state.className = "light-state";
        state.textContent = isOn
            ? "Status: ON"
            : "Status: OFF";

        const button = document.createElement("button");

        button.className = isOn ? "off" : "on";

        button.textContent = isOn
            ? "TURN OFF"
            : "TURN ON";

        button.addEventListener("click", () => {
            controlLight(id, !isOn);
        });

        card.append(title, state, button);

        container.appendChild(card);
    });
}

// Individual light control
//turns an individual light ON and OFF by sending command to the controller 
async function controlLight(id, state) {

    try {

        await api("/api/light", "POST", {
            id: id,
            state: state
        });

        await loadLights();

    } catch (error) {

        alert("Light control failed: " + error.message);
    }
}

// All lights ON/OFF
//turns all connected light ON/OFF according to the command send to the controller 
async function controlAll(state) {

    if (!connected) {
        alert("Connect to controller first");
        return;
    }

    try {

        await api("/api/lights/all", "POST", {
            state: state
        });

        await loadLights();

    } catch (error) {

        alert("Master control failed: " + error.message);
    }
}

// Automatic status refresh every 5 seconds
setInterval(async () => {

    if (connected) {

        try {

            await loadLights();

        } catch (error) {

            connected = false;

            document.getElementById("connectionStatus").textContent =
                "Connection lost: " + error.message;
        }
    }

}, 5000);

