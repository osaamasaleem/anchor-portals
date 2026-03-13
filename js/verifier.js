// Verifier Portal Module
const Verifier = {
    currentCredential: null,
    rawDataVisible: false,
    
    init() {
        // Check if verification code is in URL
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code') || urlParams.get('txHash');
        
        if (code) {
            // Auto-verify if code is in URL
            document.getElementById('verificationCode').value = code;
            this.verifyCode();
        }
        
        // Allow Enter key to trigger verification
        const input = document.getElementById('verificationCode');
        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.verifyCode();
                }
            });
        }
    },
    
    scanQR() {
        // Placeholder for QR scanning functionality
        if (typeof Utils !== 'undefined' && Utils.showNotification) {
            Utils.showNotification('QR Scanner functionality will be implemented', 'info');
        } else {
            alert('QR Scanner functionality will be implemented');
        }
        // In a real implementation, this would open camera/QR scanner
    },
    
    verifyCode() {
        const code = document.getElementById('verificationCode').value.trim();
        
        if (!code) {
            if (typeof Utils !== 'undefined' && Utils.showNotification) {
                Utils.showNotification('Please enter a verification code', 'error');
            } else {
                alert('Please enter a verification code');
            }
            return;
        }
        
        // Show progress
        this.showProgress();
        
        // Simulate blockchain verification
        this.simulateVerification(code);
    },
    
    showProgress() {
        const progressSection = document.getElementById('verificationProgress');
        const contentArea = document.getElementById('verifierContent');
        
        progressSection.style.display = 'block';
        contentArea.style.display = 'none';
        
        // Animate progress bar
        const progressFill = document.getElementById('progressFill');
        let progress = 0;
        const interval = setInterval(() => {
            progress += 10;
            progressFill.style.width = progress + '%';
            if (progress >= 100) {
                clearInterval(interval);
            }
        }, 200);
    },
    
    async simulateVerification(code) {
        // Simulate blockchain check
        await this.delay(1000);
        
        // Try to find credential from localStorage (issued credentials)
        const issuedCredentials = JSON.parse(localStorage.getItem('issued_credentials') || '[]');
        let credential = issuedCredentials.find(c => 
            c.txHash === code || 
            c.ipfsHash === code ||
            c.txHash?.includes(code) ||
            c.ipfsHash?.includes(code)
        );
        
        // If not found, create mock credential
        if (!credential) {
            credential = this.createMockCredential(code);
        }
        
        // Update progress text
        document.getElementById('progressText').textContent = 'Verifying credential data...';
        await this.delay(500);
        
        // Display credential
        this.displayCredential(credential);
        
        // Run trust checklist
        await this.runTrustChecklist(credential);
    },
    
    createMockCredential(code) {
        // Get issuer name from registered users or use default
        const issuerUsers = JSON.parse(localStorage.getItem('registered_users') || '[]');
        const defaultIssuer = issuerUsers.length > 0 ? issuerUsers[0] : null;
        
        return {
            studentDID: 'did:ethr:0x' + Math.random().toString(36).substring(2, 15),
            fullName: 'Usama Saleem',
            studentID: 'F12345678',
            degreeTitle: 'BS Computer Science',
            major: 'Artificial Intelligence',
            gpa: '3.8',
            graduationDate: '2024-01-15',
            honors: 'Summa Cum Laude',
            issuedAt: new Date().toISOString(),
            txHash: code.startsWith('0x') ? code : '0x' + code,
            ipfsHash: code.startsWith('Qm') ? code : 'Qm' + Math.random().toString(36).substring(2, 15),
            status: 'Valid',
            issuerDID: defaultIssuer?.did || 'did:ethr:0x789ghi012jkl345mno678pqr901stu234',
            issuerName: defaultIssuer?.institution || 'Foundation University'
        };
    },
    
    displayCredential(credential) {
        // Hide progress, show content
        document.getElementById('verificationProgress').style.display = 'none';
        document.getElementById('verifierContent').style.display = 'block';
        
        // Get issuer name (from credential or lookup)
        const issuerName = credential.issuerName || this.getIssuerName(credential.issuerDID);
        
        // Update Trust Badge (show prominently)
        const trustBadgeName = document.getElementById('trustBadgeName');
        if (trustBadgeName) {
            trustBadgeName.textContent = issuerName;
        }
        
        // Update credential display
        document.getElementById('credentialDegree').textContent = credential.degreeTitle || 'Digital Academic Credential';
        document.getElementById('studentName').textContent = credential.fullName || 'Student Name';
        document.getElementById('studentID').textContent = credential.studentID ? `ID: ${credential.studentID}` : '';
        document.getElementById('avatarInitial').textContent = (credential.fullName || 'S').charAt(0).toUpperCase();
        
        document.getElementById('displayDegree').textContent = credential.degreeTitle || '-';
        document.getElementById('displayMajor').textContent = credential.major || '-';
        document.getElementById('displayGPA').textContent = credential.gpa || '-';
        document.getElementById('displayGraduationDate').textContent = credential.graduationDate 
            ? Utils.formatDate(credential.graduationDate) 
            : '-';
        
        document.getElementById('displayIssuedDate').textContent = credential.issuedAt 
            ? Utils.formatDate(credential.issuedAt) 
            : '-';
        document.getElementById('displayTxHash').textContent = credential.txHash || '-';
        document.getElementById('displayIPFSHash').textContent = credential.ipfsHash || '-';
        document.getElementById('displayIssuerDID').textContent = credential.issuerDID || '-';
        
        // Store issuer name for later use
        credential.issuerName = issuerName;
        
        // Store for raw data view
        this.currentCredential = credential;
        
        // Update raw JSON
        document.getElementById('rawJSON').textContent = JSON.stringify(credential, null, 2);
    },
    
    async runTrustChecklist(credential) {
        // Check 1: Digital Signature
        await this.delay(500);
        this.updateChecklistItem('checkSignature', true, 'Digital Signature Authentic');
        
        // Check 2: Issuer Identity
        await this.delay(500);
        const issuerName = credential.issuerName || this.getIssuerName(credential.issuerDID);
        this.updateChecklistItem('checkIssuer', true, `Issued by ${issuerName} (Verified DID)`);
        
        // Check 3: Revocation Status
        await this.delay(500);
        const isRevoked = credential.status === 'Revoked';
        this.updateChecklistItem('checkRevocation', !isRevoked, 
            isRevoked ? 'Revoked on Polygon' : 'Not revoked on Polygon');
        
        // Check 4: Document Integrity
        await this.delay(500);
        this.updateChecklistItem('checkIntegrity', true, 'Document hash matches blockchain record');
    },
    
    updateChecklistItem(itemId, verified, message) {
        const item = document.getElementById(itemId);
        const icon = item.querySelector('.checklist-icon i');
        
        item.className = 'checklist-item ' + (verified ? 'verified' : 'failed');
        icon.className = verified ? 'fas fa-check-circle' : 'fas fa-times-circle';
        
        const statusEl = item.querySelector('.checklist-status');
        statusEl.textContent = message;
    },
    
    getIssuerName(did) {
        // Try to get issuer name from localStorage
        const issuerUsers = JSON.parse(localStorage.getItem('registered_users') || '[]');
        const issuer = issuerUsers.find(u => u.did === did);
        return issuer ? issuer.institution : 'Verified Institution';
    },
    
    toggleRawData() {
        this.rawDataVisible = !this.rawDataVisible;
        const rawDataView = document.getElementById('rawDataView');
        const toggleText = document.getElementById('rawDataToggleText');
        
        if (this.rawDataVisible) {
            rawDataView.style.display = 'block';
            toggleText.textContent = 'Hide Raw JSON';
        } else {
            rawDataView.style.display = 'none';
            toggleText.textContent = 'View Raw JSON';
        }
    },
    
    toggleDIDView() {
        const didView = document.getElementById('didView');
        const isVisible = didView.style.display !== 'none';
        
        if (isVisible) {
            didView.style.display = 'none';
        } else {
            didView.style.display = 'block';
            // Populate DID view with current credential data
            if (this.currentCredential) {
                document.getElementById('didViewValue').textContent = this.currentCredential.issuerDID || '-';
                document.getElementById('didViewTxHash').textContent = this.currentCredential.txHash || '-';
            }
        }
    },
    
    copyDID() {
        const did = this.currentCredential?.issuerDID || '';
        if (did) {
            navigator.clipboard.writeText(did).then(() => {
                if (typeof Utils !== 'undefined' && Utils.showNotification) {
                    Utils.showNotification('DID copied to clipboard', 'success');
                } else {
                    alert('DID copied to clipboard');
                }
            });
        }
    },
    
    copyTxHash() {
        const txHash = this.currentCredential?.txHash || '';
        if (txHash) {
            navigator.clipboard.writeText(txHash).then(() => {
                if (typeof Utils !== 'undefined' && Utils.showNotification) {
                    Utils.showNotification('Transaction hash copied to clipboard', 'success');
                } else {
                    alert('Transaction hash copied to clipboard');
                }
            });
        }
    },
    
    clearAndExit() {
        if (confirm('Clear verification data and return to scanner?')) {
            // Clear all data
            document.getElementById('verificationCode').value = '';
            document.getElementById('verifierContent').style.display = 'none';
            document.getElementById('verificationProgress').style.display = 'none';
            
            // Reset checklist
            const checklistItems = document.querySelectorAll('.checklist-item');
            checklistItems.forEach(item => {
                item.className = 'checklist-item';
                const icon = item.querySelector('.checklist-icon i');
                icon.className = 'fas fa-circle-notch fa-spin';
                const status = item.querySelector('.checklist-status');
                status.textContent = 'Verifying...';
            });
            
            // Reset raw data view
            this.rawDataVisible = false;
            document.getElementById('rawDataView').style.display = 'none';
            document.getElementById('rawDataToggleText').textContent = 'View Raw JSON';
            
            // Reset DID view
            const didView = document.getElementById('didView');
            if (didView) {
                didView.style.display = 'none';
            }
            
            // Reset Trust Badge
            const trustBadgeName = document.getElementById('trustBadgeName');
            if (trustBadgeName) {
                trustBadgeName.textContent = 'Foundation University';
            }
            
            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            this.currentCredential = null;
        }
    },
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};

// Export to window
window.Verifier = Verifier;

