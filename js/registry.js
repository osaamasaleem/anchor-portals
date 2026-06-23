/**
 * js/registry.js
 * Comprehensive Historical Registry & Search Module
 */

const CORE_SERVER = "http://localhost:5000";

const Registry = {
    completeMasterRecordsList: [],
    filteredViewList: [],

    escapeInputText: function(str) {
        if (!str) return '';
        return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }[m]));
    },

    init: async function() {
        if (typeof Auth === 'undefined' || !Auth.requireAuth()) return;
        
        const currentInstitutionUser = Auth.getCurrentUser();
        if (!currentInstitutionUser || !currentInstitutionUser.did) return;

        await this.loadMasterDatabaseRegistry(currentInstitutionUser.did);

        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.executeRegistrySearch();
            });
        }
        
        const degreeFilter = document.getElementById('degreeFilter');
        if (degreeFilter) degreeFilter.addEventListener('change', () => this.applyActiveRegistryFilters());

        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) statusFilter.addEventListener('change', () => this.applyActiveRegistryFilters());
    },

    loadMasterDatabaseRegistry: async function(issuerDID) {
        try {
            const response = await fetch(`${CORE_SERVER}/api/credentials/issuer/${encodeURIComponent(issuerDID)}`);
            if (!response.ok) throw new Error("Could not pull query listings from database indexing vectors.");
            
            this.completeMasterRecordsList = await response.json();
            this.filteredViewList = [...this.completeMasterRecordsList];
            this.renderRegistryTableRows();
        } catch (error) {
            console.error("Registry load fault:", error);
            const tbody = document.getElementById('registryBody');
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red; padding:20px;">Database Connection Offline.</td></tr>`;
            }
        }
    },

    renderRegistryTableRows: function() {
        const tbody = document.getElementById('registryBody');
        if (!tbody) return;
        
        if (this.filteredViewList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#A0AEC0; padding:30px;">No entries match your search.</td></tr>`;
            return;
        }

        let html = '';
        this.filteredViewList.forEach(cred => {
            const status = cred.status || 'Valid';
            const statusClass = status.toLowerCase() === 'valid' ? 'badge-success' :
                                status.toLowerCase() === 'pending' ? 'badge-warning' : 'badge-danger';
            
            // Build the Revoke segment (either the button or the Revoked text)
            let revokeButtonHtml = (status.toLowerCase() !== 'revoked') 
                ? `<button onclick="Registry.triggerRevocationModal('${this.escapeInputText(cred.ipfsHash)}', '${this.escapeInputText(cred.studentName)}')" class="btn btn-sm" style="background: transparent; color: #E53E3E; border: 1px solid #E53E3E;">
                     <i class="fas fa-ban"></i> Revoke
                   </button>`
                : `<span style="font-size: 12px; color: #E53E3E; font-weight: bold;"><i class="fas fa-times-circle"></i> Revoked</span>`;

            // ✅ NEW: Permanent Deliver Button
            let deliverButtonHtml = `
                <button onclick="Registry.reopenDeliveryModal('${this.escapeInputText(cred.ipfsHash)}')" class="btn btn-sm" style="background: #2B6CB0; color: white; border: none; margin-right: 5px;">
                    <i class="fas fa-paper-plane"></i> Deliver
                </button>
            `;

            html += `
                <tr>
                    <td>
                        <div style="font-weight: 600; color:#2D3748;">${this.escapeInputText(cred.studentName)}</div>
                        <div style="font-size: 11px; color: #718096;">ID: ${this.escapeInputText(cred.studentID)} | GPA: ${this.escapeInputText(cred.gpa)}</div>
                    </td>
                    <td><div style="font-family: monospace; font-size: 11px; color: #4A3A75;">${this.escapeInputText(cred.studentDID)}</div></td>
                    <td><span style="background:#EDF2F7; padding:4px 8px; border-radius:4px; font-size:12px;">${this.escapeInputText(cred.degreeTitle)}</span></td>
                    <td>${this.escapeInputText(cred.graduationDate ? cred.graduationDate.split('T')[0] : 'Recent')}</td>
                    <td><span class="badge ${statusClass}">${this.escapeInputText(status)}</span></td>
                    <td>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <a href="https://gateway.pinata.cloud/ipfs/${this.escapeInputText(cred.ipfsHash)}" target="_blank" class="btn btn-sm btn-outline"><i class="fas fa-database"></i> IPFS</a>
                            ${deliverButtonHtml}
                            ${revokeButtonHtml}
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
        document.getElementById('totalCount').textContent = this.filteredViewList.length;
    },

 // Replace this inside registry.js
    reopenDeliveryModal: function(ipfsHash) {
        try {
            // Build the exact same verification link as credential-delivery.js does
            const verificationUrl = `${window.location.origin}/pages/verify.html?cid=${ipfsHash}`;

            // Make sure the link input box has the URL if the user switches tabs
            const linkInput = document.getElementById('verificationLink');
            if (linkInput) {
                linkInput.value = verificationUrl;
            }

            const qrContainer = document.getElementById('qrCodeContainer');
            if (qrContainer) {
                qrContainer.innerHTML = ''; // Clear old QR code
                
                // Use the exact same formatting as credential-delivery.js
                if (typeof QRCode !== 'undefined') {
                    new QRCode(qrContainer, {
                        text: verificationUrl, // We pass the URL here, not the JSON payload!
                        width: 220,
                        height: 220,
                        colorDark : "#311F5A",
                        colorLight : "#FFFFFF",
                        correctLevel : QRCode.CorrectLevel.M
                    });
                } else {
                    console.error("QRCode library is missing!");
                    qrContainer.innerHTML = "<p style='color:red;'>QR Library not loaded.</p>";
                }
            }

            const modal = document.getElementById('deliveryModal');
            if (modal) {
                modal.style.display = 'flex';
            }
        } catch (error) {
            console.error("Delivery Modal Error:", error);
            alert("Could not load QR code. See console for details.");
        }
    },

    triggerRevocationModal: function(cid, studentName) {
        document.getElementById('revokeTargetCid').value = cid;
        document.getElementById('revokeStudentName').textContent = studentName;
        const input = document.getElementById('revokeConfirmationInput');
        const btn = document.getElementById('confirmRevokeBtn');
        input.value = '';
        btn.disabled = true;
        input.onkeyup = () => { btn.disabled = (input.value !== 'REVOKE'); };
        document.getElementById('revokeModal').style.display = 'flex';
    },

    executeRevocation: async function() {
        const cid = document.getElementById('revokeTargetCid').value;
        const btn = document.getElementById('confirmRevokeBtn');
        btn.textContent = "Processing... (Wait 30s)";
        btn.disabled = true;

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 60000);

            const response = await fetch(`${CORE_SERVER}/api/credentials/revoke/${cid}`, { 
                method: 'PUT',
                signal: controller.signal 
            });

            clearTimeout(timeoutId);

            if (response.ok) {
                alert("✅ Successfully revoked on Blockchain and Database.");
                document.getElementById('revokeModal').style.display = 'none';
                await this.loadMasterDatabaseRegistry(Auth.getCurrentUser().did);
            } else {
                alert("❌ Revocation failed on server.");
            }
        } catch (error) {
            console.error(error);
            alert("❌ Network Error: The server took too long. Please wait 1 minute then refresh the page to check if it revoked.");
        } finally {
            btn.textContent = "Permanently Revoke";
            btn.disabled = false;
        }
    },

    executeRegistrySearch: function() {
        const term = document.getElementById('searchInput').value.toLowerCase().trim();
        this.applyActiveRegistryFilters(term);
    },

    applyActiveRegistryFilters: function(forcedSearchTerm = "") {
        const searchInput = document.getElementById('searchInput');
        const searchFieldText = typeof forcedSearchTerm === 'string' && forcedSearchTerm !== "" ? forcedSearchTerm : (searchInput ? searchInput.value.toLowerCase().trim() : "");
        const degreeSelection = document.getElementById('degreeFilter')?.value || "";
        const statusSelection = document.getElementById('statusFilter')?.value || "";
        
        this.filteredViewList = this.completeMasterRecordsList.filter(cred => {
            let match = true;
            if (searchFieldText) match = match && (cred.studentName.toLowerCase().includes(searchFieldText) || cred.studentDID.toLowerCase().includes(searchFieldText) || cred.degreeTitle.toLowerCase().includes(searchFieldText));
            if (degreeSelection) match = match && cred.degreeTitle.toLowerCase().includes(degreeSelection.toLowerCase());
            if (statusSelection) match = match && (cred.status || 'Valid').toLowerCase() === statusSelection.toLowerCase();
            return match;
        });
        this.renderRegistryTableRows();
    },

    resetRegistryFilters: function() {
        document.getElementById('searchInput').value = '';
        document.getElementById('degreeFilter').value = '';
        document.getElementById('statusFilter').value = '';
        this.filteredViewList = [...this.completeMasterRecordsList];
        this.renderRegistryTableRows();
    }
};

window.Registry = Registry;