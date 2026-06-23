/**
 * credential-delivery.js
 * Handles credential distribution workflows and dynamic client-side QR generation
 */

const CredentialDelivery = {
    currentCredential: null,

    init: function(credential) {
        this.currentCredential = credential;
        console.log("Delivery component context initialized for client package mapping:", credential);
    },

    showDeliveryOptions: function() {
        if (!this.currentCredential) return;

        // Build verification link targeting the standalone verification portal module
        const verificationUrl = `${window.location.origin}/pages/verify.html?cid=${this.currentCredential.ipfsHash}`;
        document.getElementById('verificationLink').value = verificationUrl;

        // Display modal wrapper interface container element explicitly
        document.getElementById('deliveryModal').style.display = 'flex';
        
        // Auto-render default initial active component view state tabs contents
        this.showTab('link');
        this.generateVerificationQRCode(verificationUrl);
    },

    closeModal: function() {
        document.getElementById('deliveryModal').style.display = 'none';
    },

    showTab: function(tabName) {
        // Toggle tab execution controls components classes loops updates
        document.querySelectorAll('.delivery-tab').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.delivery-content').forEach(content => content.classList.remove('active'));

        if (tabName === 'link') {
            document.getElementById('tabLink').classList.add('active');
            document.getElementById('deliveryLink').classList.add('active');
        } else if (tabName === 'qr') {
            document.getElementById('tabQR').classList.add('active');
            document.getElementById('deliveryQR').classList.add('active');
        }
    },

    copyLink: function() {
        const copyTarget = document.getElementById('verificationLink');
        copyTarget.select();
        copyTarget.setSelectionRange(0, 99999);
        navigator.clipboard.writeText(copyTarget.value);
        
        if (typeof Utils !== 'undefined' && Utils.showNotification) {
            Utils.showNotification("Verification link copied to clipboard successfully!", "success");
        } else {
            alert("Link copied successfully!");
        }
    },

    generateVerificationQRCode: function(textData) {
        const container = document.getElementById('qrCodeContainer');
        container.innerHTML = ""; // Clear old visual buffers

        try {
            // ✅ Initialize the standalone browser-ready qrcodejs generation loop
            new QRCode(container, {
                text: textData,
                width: 220,
                height: 220,
                colorDark : "#311F5A", // Matches your institutional brand layout palette
                colorLight : "#FFFFFF",
                correctLevel : QRCode.CorrectLevel.M
            });
            
            console.log("✅ QR Code asset compiled and mounted successfully via qrcodejs engine.");
        } catch (error) {
            console.error("QR Code generation runtime fault:", error);
            container.innerHTML = "<p style='color:#EF4444; font-size:14px; font-weight:600; padding:10px;'>QR Generation Fault</p>";
        }
    }
};

window.CredentialDelivery = CredentialDelivery;