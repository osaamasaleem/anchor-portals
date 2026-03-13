// Credential Delivery Module
const CredentialDelivery = {
    currentCredential: null,
    verificationLink: '',
    verificationCode: '',
    
    init(credential) {
        this.currentCredential = credential;
        
        // Generate verification link
        const baseUrl = window.location.origin + window.location.pathname.replace('/pages/preview.html', '');
        const verifierUrl = `${baseUrl}/verifier-portal/pages/dashboard.html`;
        this.verificationLink = `${verifierUrl}?txHash=${encodeURIComponent(credential.txHash)}`;
        
        // Use transaction hash as verification code
        this.verificationCode = credential.txHash;
    },
    
    showDeliveryOptions() {
        if (!this.currentCredential) {
            // Try to get credential from URL params
            const urlParams = new URLSearchParams(window.location.search);
            const txHash = urlParams.get('txHash');
            
            if (txHash) {
                const credentials = JSON.parse(localStorage.getItem('issued_credentials') || '[]');
                const credential = credentials.find(c => c.txHash === txHash);
                
                if (credential) {
                    this.init(credential);
                } else {
                    // Create minimal credential from URL params
                    this.init({
                        txHash: txHash,
                        ipfsHash: urlParams.get('ipfsHash') || '',
                        fullName: urlParams.get('studentName') || 'Student'
                    });
                }
            } else {
                Utils.showNotification('No credential data found', 'error');
                return;
            }
        }
        
        // Update delivery options with current credential data
        document.getElementById('verificationLink').value = this.verificationLink;
        document.getElementById('verificationCode').value = this.verificationCode;
        
        // Show modal
        document.getElementById('deliveryModal').style.display = 'flex';
        
        // Generate QR code if QR tab is active
        const qrTab = document.getElementById('tabQR');
        if (qrTab && qrTab.classList.contains('active')) {
            this.generateQRCode();
        }
    },
    
    showTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.delivery-content').forEach(content => {
            content.style.display = 'none';
        });
        document.querySelectorAll('.delivery-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(`delivery${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).style.display = 'block';
        document.getElementById(`tab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
        
        // Generate QR code if QR tab is selected
        if (tabName === 'qr') {
            this.generateQRCode();
        }
    },
    
    generateQRCode() {
        const container = document.getElementById('qrCodeContainer');
        container.innerHTML = ''; // Clear previous QR code
        
        // Check if QRCode library is loaded
        if (typeof QRCode === 'undefined') {
            container.innerHTML = '<p style="color: #822727; padding: 20px;">QR Code library not loaded. Please refresh the page.</p>';
            return;
        }
        
        // Generate QR code with the verification link
        QRCode.toCanvas(container, this.verificationLink, {
            width: 256,
            margin: 2,
            color: {
                dark: '#311F5A',
                light: '#FFFFFF'
            }
        }, function (error) {
            if (error) {
                console.error('QR Code generation error:', error);
                container.innerHTML = '<p style="color: #822727; padding: 20px;">Error generating QR code. Please try again.</p>';
            }
        });
    },
    
    copyLink() {
        const linkInput = document.getElementById('verificationLink');
        linkInput.select();
        linkInput.setSelectionRange(0, 99999); // For mobile devices
        
        navigator.clipboard.writeText(this.verificationLink).then(() => {
            Utils.showNotification('Link copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback for older browsers
            try {
                document.execCommand('copy');
                Utils.showNotification('Link copied to clipboard!', 'success');
            } catch (err) {
                Utils.showNotification('Failed to copy link', 'error');
            }
        });
    },
    
    copyCode() {
        const codeInput = document.getElementById('verificationCode');
        codeInput.select();
        codeInput.setSelectionRange(0, 99999); // For mobile devices
        
        navigator.clipboard.writeText(this.verificationCode).then(() => {
            Utils.showNotification('Verification code copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback for older browsers
            try {
                document.execCommand('copy');
                Utils.showNotification('Verification code copied to clipboard!', 'success');
            } catch (err) {
                Utils.showNotification('Failed to copy code', 'error');
            }
        });
    },
    
    downloadQR() {
        const canvas = document.querySelector('#qrCodeContainer canvas');
        if (canvas) {
            const link = document.createElement('a');
            link.download = `credential-qr-${this.currentCredential.txHash.substring(0, 10)}.png`;
            link.href = canvas.toDataURL();
            link.click();
            Utils.showNotification('QR code downloaded!', 'success');
        } else {
            Utils.showNotification('QR code not generated yet', 'error');
        }
    },
    
    closeModal() {
        document.getElementById('deliveryModal').style.display = 'none';
    }
};

// Export to window
window.CredentialDelivery = CredentialDelivery;

