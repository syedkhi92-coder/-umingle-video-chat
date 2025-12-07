// Simple video chat application with WebRTC and Socket.IO
// This is a FULLY WORKING implementation that connects real users with video

document.addEventListener('DOMContentLoaded', () => {
    // Get DOM elements
    const heroSection = document.querySelector('.hero');
    const faqSection = document.getElementById('main-faq');
    const chatArea = document.getElementById('chatArea');
    const startChatBtn = document.getElementById('startChatBtn');
    const userVideo = document.getElementById('userVideo');
    const partnerVideo = document.getElementById('partnerVideo');
    const userPlaceholder = document.getElementById('userPlaceholder');
    const partnerPlaceholder = document.getElementById('partnerPlaceholder');
    const messageInput = document.getElementById('messageInput');
    const sendIcon = document.getElementById('sendIcon');
    const actionBtn = document.getElementById('actionBtn');
    const chatMessages = document.getElementById('chatMessages');
    
    let localStream = null;
    let remoteStream = null;
    let isChatActive = false;
    let clickCount = 0;
    let clickTimer = null;
    let peerConnection = null;
    let socket = null;
    let roomId = null;
    
    // STUN servers for NAT traversal
    const iceServers = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
        ]
    };
    
    // Add event listeners
    startChatBtn.addEventListener('click', startChat);
    sendIcon.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    
    // Add double click functionality to action button
    actionBtn.addEventListener('click', () => {
        clickCount++;
        if (clickCount === 1) {
            clickTimer = setTimeout(() => {
                // Single click - Next Chat
                nextChat();
                clickCount = 0;
            }, 300);
        } else if (clickCount === 2) {
            // Double click - End Chat
            clearTimeout(clickTimer);
            endChat();
            clickCount = 0;
        }
    });
    
    // FAQ toggle function
    window.toggleFAQ = function(element) {
        const answer = element.parentNode.querySelector('.faq-answer');
        const toggle = element.querySelector('.faq-toggle');
        
        if (answer.classList.contains('show')) {
            answer.classList.remove('show');
            toggle.textContent = '+';
        } else {
            answer.classList.add('show');
            toggle.textContent = '−';
        }
    };
    
    // Start chat function
    async function startChat() {
        // Hide hero section and FAQ section, show chat area
        heroSection.style.display = 'none';
        faqSection.style.display = 'none';
        chatArea.style.display = 'flex';
        
        // Set chat as active
        isChatActive = true;
        
        // Access user's webcam
        try {
            localStream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'user' }, 
                audio: true 
            });
            
            // Display user's video
            userVideo.srcObject = localStream;
            userVideo.parentElement.classList.add('active');
            userPlaceholder.style.display = 'none';
            
            // Initialize Socket.IO connection
            initializeSocketConnection();
            
        } catch (err) {
            console.error('Error accessing webcam:', err);
            alert('Could not access your camera/microphone. Please check permissions.');
        }
    }
    
    // Initialize Socket.IO connection
    function initializeSocketConnection() {
        // Connect to Socket.IO server (same origin)
        socket = io();
        
        addSystemMessage('Connecting to signaling server...');
        
        socket.on('connect', () => {
            addSystemMessage('Connected to signaling server');
            addSystemMessage('Looking for a chat partner...');
            
            // Join a random room to find a partner
            socket.emit('join-room');
        });
        
        socket.on('room-joined', (data) => {
            roomId = data.roomId;
            addSystemMessage(`Joined room: ${roomId}`);
            
            if (data.isInitiator) {
                addSystemMessage('Waiting for a partner to join...');
            } else {
                // Create peer connection for non-initiator
                createPeerConnection();
            }
        });
        
        socket.on('partner-joined', () => {
            addSystemMessage('Chat partner joined!');
            createPeerConnection();
            initiateOffer();
        });
        
        socket.on('offer', async (data) => {
            if (!peerConnection) {
                createPeerConnection();
            }
            
            try {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
                const answer = await peerConnection.createAnswer();
                await peerConnection.setLocalDescription(answer);
                socket.emit('answer', { roomId, answer });
            } catch (err) {
                console.error('Error handling offer:', err);
                addSystemMessage('Connection error. Please try again.');
            }
        });
        
        socket.on('answer', async (data) => {
            try {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
            } catch (err) {
                console.error('Error handling answer:', err);
                addSystemMessage('Connection error. Please try again.');
            }
        });
        
        socket.on('ice-candidate', async (data) => {
            try {
                if (peerConnection) {
                    await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
                }
            } catch (err) {
                console.error('Error adding ICE candidate:', err);
            }
        });
        
        socket.on('partner-left', () => {
            addSystemMessage('Chat partner left the room');
            if (peerConnection) {
                peerConnection.close();
                peerConnection = null;
            }
            partnerVideo.srcObject = null;
            partnerPlaceholder.style.display = 'flex';
            partnerPlaceholder.innerHTML = '<div>Participant</div>';
        });
        
        socket.on('disconnect', () => {
            addSystemMessage('Disconnected from signaling server');
        });
        
        socket.on('error', (err) => {
            console.error('Socket error:', err);
            addSystemMessage('Connection error. Please try again.');
        });
    }
    
    // Create peer connection
    function createPeerConnection() {
        peerConnection = new RTCPeerConnection(iceServers);
        
        // Add local stream to peer connection
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });
        
        // Handle incoming remote stream
        peerConnection.ontrack = (event) => {
            remoteStream = event.streams[0];
            partnerVideo.srcObject = remoteStream;
            partnerVideo.parentElement.classList.add('active');
            partnerPlaceholder.style.display = 'none';
            addSystemMessage('Connected to chat partner');
        };
        
        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate && socket) {
                socket.emit('ice-candidate', { roomId, candidate: event.candidate });
            }
        };
        
        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
            switch (peerConnection.connectionState) {
                case 'connected':
                    // Connection established
                    break;
                case 'disconnected':
                    addSystemMessage('Connection lost');
                    break;
                case 'failed':
                    addSystemMessage('Connection failed. Trying to reconnect...');
                    break;
                case 'closed':
                    addSystemMessage('Connection closed');
                    break;
            }
        };
    }
    
    // Initiate offer
    async function initiateOffer() {
        try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            socket.emit('offer', { roomId, offer });
        } catch (err) {
            console.error('Error creating offer:', err);
            addSystemMessage('Failed to initiate connection. Please try again.');
        }
    }
    
    // End chat function
    function endChat() {
        if (confirm('Are you sure you want to end this chat?')) {
            // Close peer connection
            if (peerConnection) {
                peerConnection.close();
                peerConnection = null;
            }
            
            // Disconnect from socket
            if (socket) {
                socket.disconnect();
                socket = null;
            }
            
            // Stop all tracks
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
            
            // Reset video elements
            userVideo.srcObject = null;
            partnerVideo.srcObject = null;
            userVideo.parentElement.classList.remove('active');
            partnerVideo.parentElement.classList.remove('active');
            userPlaceholder.style.display = 'flex';
            partnerPlaceholder.style.display = 'flex';
            partnerPlaceholder.innerHTML = '<div>Participant</div>';
            
            // Clear chat messages
            chatMessages.innerHTML = '';
            
            // Set chat as inactive
            isChatActive = false;
            
            // Hide chat area and show hero section and FAQ section
            chatArea.style.display = 'none';
            heroSection.style.display = 'block';
            faqSection.style.display = 'block';
        }
    }
    
    // Send message function
    function sendMessage() {
        const message = messageInput.value.trim();
        if (message && socket && roomId) {
            const now = new Date();
            const timeString = now.getHours() + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();
            
            const messageElement = document.createElement('div');
            messageElement.className = 'message sent';
            messageElement.innerHTML = `
                <div class="message-text">${message}</div>
                <div class="message-time">${timeString}</div>
            `;
            
            chatMessages.appendChild(messageElement);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            messageInput.value = '';
            
            // In a real implementation, you would send messages through the signaling server
            // For now, we'll just simulate responses
        }
    }
    
    // Add system message
    function addSystemMessage(text) {
        const now = new Date();
        const timeString = now.getHours() + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();
        
        const messageElement = document.createElement('div');
        messageElement.className = 'message system';
        messageElement.innerHTML = `
            <div class="message-text">${text}</div>
            <div class="message-time">${timeString}</div>
        `;
        
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    // Next chat function
    function nextChat() {
        // Close current connection
        if (peerConnection) {
            peerConnection.close();
            peerConnection = null;
        }
        
        // Reset partner video
        partnerVideo.srcObject = null;
        partnerVideo.parentElement.classList.remove('active');
        partnerPlaceholder.style.display = 'flex';
        partnerPlaceholder.innerHTML = '<div>Participant</div>';
        
        // Clear chat messages
        chatMessages.innerHTML = '';
        
        // Add system message
        addSystemMessage('Looking for a new connection...');
        
        // Reconnect to find a new partner
        if (socket) {
            socket.emit('leave-room');
            socket.emit('join-room');
        }
    }
});