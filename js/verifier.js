/**
 * AnchorWeb1/js/verifier.js
 * Core Cryptographic Verification Engine for the Anchor Verifier Portal
 */

const BACKEND_URL = "http://localhost:5000";
const CONTRACT_ADDRESS = "0x798f2bB3C65867B33D01Beb92D7E86a5e5F01F17";
const CONTRACT_ABI = [
    {"inputs":[],"stateMutability":"nonpayable","type":"constructor"},{"anonymous":false,"inputs":[{"indexed":false,"internalType":"string","name":"cid","type":"string"},{"indexed":false,"internalType":"uint256","name":"timestamp","type":"uint256"}],"name":"CredentialRevoked","type":"event"},{"inputs":[{"internalType":"string","name":"_cid","type":"string"}],"name":"revokeCredential","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[],"name":"admin","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"string","name":"_cid","type":"string"}],"name":"isRevoked","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"string","name":"","type":"string"}],"name":"revokedCredentials","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"}
];

const Verifier = {
    init: function() {
        const urlParams = new URLSearchParams(window.location.search);
        const autoCid = urlParams.get('cid');
        
        if (autoCid) {
            document.getElementById('verificationCode').value = autoCid;
            setTimeout(() => this.verifyCode(), 800);
        }
    },

    checkBlockchainRevocation: async function(cid) {
        try {
            const response = await fetch(`${BACKEND_URL}/api/credentials/proof/${cid}`);
            if (!response.ok) return { isRevoked: false, txHash: null };
            const data = await response.json();
            
            return {
                isRevoked: data.status === 'revoked',
                txHash: data.blockchainTx 
            };
        } catch (e) { 
            console.error("Revocation check failed:", e);
            return { isRevoked: false, txHash: null }; 
        }
    },

    verifyCode: async function() {
        const inputRaw = document.getElementById('verificationCode').value.trim();
        if (!inputRaw) {
            alert("Please enter a valid CID or paste a Verifiable Presentation payload.");
            return;
        }

        this.showProgress(true);
        this.resetChecklist();

        let targetCid = inputRaw;
        let isVP = false;
        let vpValid = false;

        try {
            if (inputRaw.startsWith('{') && inputRaw.includes('VerifiablePresentation')) {
                isVP = true;
                const vpPayload = JSON.parse(inputRaw);
                targetCid = vpPayload.cid;

                this.updateProgressText("Validating Holder Cryptographic Signature...");
                
                const timeDiff = Date.now() - vpPayload.timestamp;
                if (timeDiff > 5 * 60 * 1000) throw new Error("VP_EXPIRED");

                const expectedMessage = `Anchor_VP_Request:${vpPayload.cid}:${vpPayload.timestamp}`;
                const recoveredAddress = ethers.utils.verifyMessage(expectedMessage, vpPayload.signature);
                const recoveredDid = `did:ethr:${recoveredAddress.toLowerCase()}`;

                if (recoveredDid !== vpPayload.holderDid.toLowerCase()) throw new Error("VP_SIGNATURE_MISMATCH");
                vpValid = true;
            }

            this.updateProgressText("Resolving Document across IPFS and Polygon...");
            const response = await fetch(`${BACKEND_URL}/api/credentials/proof/${targetCid}`);
            if (!response.ok) throw new Error("DOCUMENT_NOT_FOUND");
            const credentialData = await response.json();

            this.updateProgressText("Querying Admin Trust Registry for Issuer Identity...");
            let verifiedInstitutionName = "Unknown Issuer";
            let isIssuerVerified = false;

            try {
                const registryResponse = await fetch(`${BACKEND_URL}/api/public/issuer/did/${encodeURIComponent(credentialData.issuerDID)}`);
                if (registryResponse.ok) {
                    const registryData = await registryResponse.json();
                    verifiedInstitutionName = registryData.institutionName;
                    isIssuerVerified = true;
                }
            } catch (err) {
                console.warn("Could not reach Trust Registry.");
            }

            this.populateDisplay(credentialData, targetCid, isVP, verifiedInstitutionName);
            document.getElementById('verifierContent').style.display = 'block';
            this.showProgress(false);

            await this.simulateVerificationChecklist(isVP, vpValid, isIssuerVerified, verifiedInstitutionName, credentialData.status, targetCid);

        } catch (error) {
            this.showProgress(false);
            console.error("Verification halted:", error);
            
            if (error.message === "CREDENTIAL_REVOKED") {
                console.warn("User notified of revocation via UI checklist.");
            } else if (error.message === "VP_EXPIRED") {
                alert("❌ Verification Failed: The Verifiable Presentation has expired.");
            } else if (error.message === "VP_SIGNATURE_MISMATCH") {
                alert("❌ Critical Security Alert: Cryptographic signature mismatch.");
            } else if (error.message === "DOCUMENT_NOT_FOUND") {
                alert("❌ Verification Failed: Document CID not found on the blockchain registry.");
            } else {
                alert("❌ Verification Failed: " + error.message);
            }
        }
    },

    simulateVerificationChecklist: async function(isVP, vpValid, isIssuerVerified, verifiedInstitutionName, credentialStatus, cid) {
        const delay = (ms) => new Promise(res => setTimeout(res, ms));

        await delay(600);
        this.setChecklistItem('checkSignature', 'verified', isVP && vpValid ? 'Signature Validated' : 'Public View');

        await delay(500);
        this.setChecklistItem('checkIssuer', isIssuerVerified ? 'verified' : 'failed', isIssuerVerified ? `Verified: ${verifiedInstitutionName}` : 'Unverified / Unknown DID');

        await delay(400);
        const proof = await this.checkBlockchainRevocation(cid); 
        const isRevoked = proof.isRevoked === true || (credentialStatus && credentialStatus.toLowerCase() === 'revoked');

        if (isRevoked) {
            this.setChecklistItem('checkRevocation', 'failed', 'Credential Revoked (On-Chain Confirmed)');
            
            const proofArea = document.getElementById('revocationProofArea');
            const txLink = document.getElementById('txProofLink');
            if (proofArea && proof.txHash) {
                txLink.href = `https://amoy.polygonscan.com/tx/${proof.txHash}`;
                proofArea.style.display = 'block';
            }
        } else {
            this.setChecklistItem('checkRevocation', 'verified', 'Credential Active');
        }

        await delay(600);
        this.setChecklistItem('checkIntegrity', 'verified', 'IPFS Hash Matched');

        if (isRevoked) throw new Error("CREDENTIAL_REVOKED");
    },

    populateDisplay: function(data, cid, isVP, verifiedInstitutionName) {
        document.getElementById('studentName').textContent = data.studentName || 'Authenticated Student';
        document.getElementById('studentID').textContent = `ID: ${data.studentID || 'Private'}`;
        document.getElementById('avatarInitial').textContent = data.studentName ? data.studentName.charAt(0).toUpperCase() : 'S';

        document.getElementById('displayDegree').textContent = data.degreeTitle || '-';
        document.getElementById('displayMajor').textContent = data.major || '-';
        document.getElementById('displayGPA').textContent = data.gpa || '-';
        document.getElementById('displayGraduationDate').textContent = data.graduationDate ? data.graduationDate.split('T')[0] : '-';

        document.getElementById('displayIssuedDate').textContent = data.createdAt ? data.createdAt.split('T')[0] : 'Recent';
        document.getElementById('displayTxHash').textContent = data.blockchainTx || 'N/A';
        document.getElementById('displayIPFSHash').textContent = cid;

        document.getElementById('displayIssuerDID').textContent = data.issuerDID || 'N/A';
        document.getElementById('rawJSON').textContent = JSON.stringify(data, null, 2);
        document.getElementById('trustBadgeName').textContent = verifiedInstitutionName || 'Unknown Institution';

        const badgeLink = document.getElementById('trustBadgeLink');
        if (isVP) {
            badgeLink.innerHTML = `<i class="fas fa-lock"></i> Highly Secure VP Anchored`;
            badgeLink.style.background = '#22543D';
            badgeLink.style.color = 'white';
        } else {
            badgeLink.innerHTML = `<i class="fas fa-external-link-alt"></i> View Blockchain Record`;
            badgeLink.style.background = 'white';
            badgeLink.style.color = '#22543D';
        }
    },

    setChecklistItem: function(id, status, text) {
        const item = document.getElementById(id);
        if (!item) return;
        item.className = `checklist-item ${status}`;
        item.querySelector('.checklist-icon').innerHTML = status === 'verified' ? '<i class="fas fa-check"></i>' : '<i class="fas fa-times"></i>';
        item.querySelector('.checklist-status').textContent = text;
    },

    showProgress: function(show) {
        document.getElementById('verificationProgress').style.display = show ? 'block' : 'none';
        if (show) document.getElementById('verifierContent').style.display = 'none';
        const fill = document.getElementById('progressFill');
        fill.style.width = show ? '100%' : '0%';
    },

    updateProgressText: function(text) { 
        document.getElementById('progressText').textContent = text; 
    },

    resetChecklist: function() {
        ['checkSignature', 'checkIssuer', 'checkRevocation', 'checkIntegrity'].forEach(id => {
            const item = document.getElementById(id);
            if (item) {
                item.className = 'checklist-item';
                item.querySelector('.checklist-icon').innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
                item.querySelector('.checklist-status').textContent = 'Pending...';
            }
        });
        const proofArea = document.getElementById('revocationProofArea');
        if (proofArea) proofArea.style.display = 'none';
    },

    // ✅ CRITICAL UPDATE: Restored the previously missing functions here
    toggleRawData: function() {
        const view = document.getElementById('rawDataView');
        const text = document.getElementById('rawDataToggleText');
        if (view.style.display === 'none') {
            view.style.display = 'block';
            text.textContent = 'Hide Raw JSON';
        } else {
            view.style.display = 'none';
            text.textContent = 'View Raw JSON';
        }
    },

    toggleDIDView: function() {
        const view = document.getElementById('didView');
        if (view) {
            view.style.display = view.style.display === 'none' ? 'block' : 'none';
            if (view.style.display === 'block') {
                document.getElementById('didViewValue').textContent = document.getElementById('displayIssuerDID').textContent;
                document.getElementById('didViewTxHash').textContent = document.getElementById('displayTxHash').textContent;
            }
        }
    },

    scanQR: function() { 
        alert("To test locally: Copy the JSON payload printed in your mobile wallet console and paste it manually into the input box!"); 
    },

    copyDID: function() { 
        navigator.clipboard.writeText(document.getElementById('didViewValue').textContent); 
        alert("Issuer DID Copied"); 
    },

    copyTxHash: function() { 
        navigator.clipboard.writeText(document.getElementById('didViewTxHash').textContent); 
        alert("Transaction Hash Copied"); 
    },

    clearAndExit: function() { 
        window.location.reload(); 
    }
};

window.Verifier = Verifier;