/**
 * js/dashboard.js
 * Real-Time Analytics & Security Ingestion Dashboard Module
 */

const BACKEND_URL = "http://localhost:5000"; // Centralized backend route target

const Dashboard = {
    activeRecords: [],

    /**
     * Cross-Site Scripting (XSS) Sanitization Gateway
     */
    escapeHtml: function(string) {
        if (!string) return '';
        return String(string).replace(/[&<>"']/g, function(match) {
            const escapeMap = {
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;'
            };
            return escapeMap[match];
        });
    },

    init: async function() {
        const userData = localStorage.getItem('issuer_user');
        if (!userData) {
            window.location.href = 'login.html';
            return;
        }

        const user = JSON.parse(userData);

        // Update Document Header Context
        if (document.getElementById('institutionNameDisplay')) {
            document.getElementById('institutionNameDisplay').textContent = user.institutionName || "Authorized Institution";
        }
        if (document.getElementById('userDIDDisplay')) {
            document.getElementById('userDIDDisplay').textContent = user.did;
        }

        // Synchronize Global Shell Components
        if (document.getElementById('institutionName')) {
            document.getElementById('institutionName').textContent = user.institutionName || "Authorized Institution";
        }
        if (document.getElementById('userDID')) {
            document.getElementById('userDID').textContent = user.did;
        }

        // Fetch Live Dataset
        await this.fetchRealTimeData(user.did);
    },

    /**
     * Pulls active ledger profiles from the MongoDB log cluster
     */
    fetchRealTimeData: async function(issuerDID) {
        try {
            // Fetch credentials matching this specific issuer DID to enforce organizational security boundaries
            const response = await fetch(`${BACKEND_URL}/api/credentials/issuer/${encodeURIComponent(issuerDID)}`);
            
            if (!response.ok) throw new Error("Failed to capture historical activity log tables.");
            
            this.activeRecords = await response.json();
            
            // Execute analytical computation rendering passes
            this.computeStatistics();
            this.loadRecentActivities();
            this.computeTopDegrees();

        } catch (error) {
            console.error("Dashboard dataset pipeline synchronization failure:", error);
            if (typeof Utils !== 'undefined' && Utils.showNotification) {
                Utils.showNotification("Network Error: Could not load live ledger tracking rows.", "error");
            }
        }
    },

    /**
     * Processes live arrays to calculate real-time analytics
     */
    computeStatistics: function() {
        const statsGrid = document.getElementById('statsGrid');
        if (!statsGrid) return;

        const totalIssued = this.activeRecords.length;
        const revokedCount = this.activeRecords.filter(r => r.status && r.status.toLowerCase() === 'revoked').length;
        const pendingCount = this.activeRecords.filter(r => r.status && r.status.toLowerCase() === 'pending').length;
        
        // Count unique student profiles using a unique DID tracking hash set
        const uniqueStudentsSet = new Set(this.activeRecords.map(r => r.studentDID));
        const activeStudentsCount = uniqueStudentsSet.size;

        const metricsData = [
            { title: 'Total Issued', value: totalIssued.toLocaleString(), change: 'Live Matrix', positive: true },
            { title: 'Pending Acceptance', value: pendingCount.toLocaleString(), change: 'Queue Track', positive: null },
            { title: 'Revoked Certificates', value: revokedCount.toLocaleString(), change: 'Ledger Audit', positive: false },
            { title: 'Registered Students', value: activeStudentsCount.toLocaleString(), change: 'Unique Profiles', positive: true }
        ];

        let html = '';
        metricsData.forEach(stat => {
            const changeClass = stat.positive === true ? 'positive' : stat.positive === false ? 'negative' : '';
            html += `
                <div class="stats-card">
                    <div class="stats-card__title">${this.escapeHtml(stat.title)}</div>
                    <div class="stats-card__value">${this.escapeHtml(stat.value)}</div>
                    <div class="stats-card__change ${changeClass}">
                        <span style="font-size: 12px; font-weight:600; color: #4A5568;">[ ${this.escapeHtml(stat.change)} ]</span>
                    </div>
                </div>
            `;
        });
        
        statsGrid.innerHTML = html;
    },

    loadRecentActivities: function() {
        const tbody = document.querySelector('#recentActivity tbody');
        if (!tbody) return;

        if (this.activeRecords.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#A0AEC0; padding:30px;">No records currently anchored to this institution.</td></tr>`;
            return;
        }

        // Sort descending by issue timestamp and slice top 10 rows
        const structuralRecentRows = [...this.activeRecords]
            .sort((a, b) => new Date(b.createdAt || Date.now()) - new Date(a.createdAt || Date.now()))
            .slice(0, 10);

        let html = '';
        structuralRecentRows.forEach(activity => {
            const activeStatus = activity.status || 'Valid';
            const statusClass = activeStatus.toLowerCase() === 'valid' ? 'badge-success' :
                                activeStatus.toLowerCase() === 'pending' ? 'badge-warning' : 'badge-danger';

            const cleanTxHash = activity.blockchainTx || '';
            const cleanIpfsHash = activity.ipfsHash || '';
            const displayDate = activity.graduationDate ? activity.graduationDate.split('T')[0] : 'Recent';

            // ✅ NEW: Draw the Revoke button conditionally
            let revokeButtonHtml = '';
            if (activeStatus.toLowerCase() !== 'revoked') {
                revokeButtonHtml = `
                    <button onclick="Dashboard.revokeCredential('${this.escapeHtml(cleanIpfsHash)}')" class="btn btn-sm" style="background: transparent; color: #E53E3E; border: 1px solid #E53E3E;">
                        <i class="fas fa-ban"></i> Revoke
                    </button>
                `;
            } else {
                revokeButtonHtml = `<span style="font-size: 12px; color: #E53E3E; font-weight: bold;"><i class="fas fa-times-circle"></i> Revoked</span>`;
            }

            html += `
                <tr>
                    <td style="font-weight:600; color:#2D3748;">${this.escapeHtml(activity.studentName)}</td>
                    <td><span style="background:#EDF2F7; padding:4px 8px; border-radius:4px; font-size:13px; font-weight:500;">${this.escapeHtml(activity.degreeTitle)}</span></td>
                    <td>${this.escapeHtml(displayDate)}</td>
                    <td><span class="badge ${statusClass}">${this.escapeHtml(activeStatus)}</span></td>
                    <td>
                        ${cleanTxHash && !cleanTxHash.startsWith('Local_') ? `
                            <a href="https://amoy.polygonscan.com/tx/${this.escapeHtml(cleanTxHash)}" 
                               target="_blank" style="font-family: monospace; font-size: 12px; color:#4A3A75; font-weight:600;">
                                ${this.escapeHtml(cleanTxHash.substring(0, 10))}... <i class="fas fa-external-link-alt" style="font-size:9px;"></i>
                            </a>
                        ` : `<span style="color:#A0AEC0; font-style:italic; font-size:12px;">Local Cache Sandbox</span>`}
                    </td>
                    <td>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <a href="https://gateway.pinata.cloud/ipfs/${this.escapeHtml(cleanIpfsHash)}" 
                               target="_blank" class="btn btn-sm btn-outline">
                               <i class="fas fa-eye"></i> JSON
                            </a>
                            ${revokeButtonHtml}
                        </div>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    },

    /**
     * ✅ NEW: Revocation Trigger Function
     */
    revokeCredential: async function(cid) {
        const confirmRevoke = confirm("🚨 Are you absolutely sure you want to revoke this credential? This action will permanently invalidate it for all future verifications.");
        
        if (!confirmRevoke) return;

        try {
            const response = await fetch(`${BACKEND_URL}/api/credentials/revoke/${cid}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();

            if (response.ok) {
                alert("✅ " + data.message);
                // Refresh data to instantly update UI table
                this.refreshData(); 
            } else {
                alert("❌ Failed to revoke: " + data.message);
            }
        } catch (error) {
            console.error("Revocation Error:", error);
            alert("❌ Network error while trying to revoke credential.");
        }
    },

    /**
     * Analytical Aggregation Engine: Calculates real-time degree frequency distributions
     */
    computeTopDegrees: function() {
        const container = document.querySelector('.info-grid');
        if (!container) return;

        if (this.activeRecords.length === 0) {
            container.innerHTML = `<div style="text-align:center; color:#A0AEC0; font-size:13px; padding-top:20px;">No metrics distributed.</div>`;
            return;
        }

        const mapDistributionCounter = {};
        this.activeRecords.forEach(r => {
            const title = r.degreeTitle || "Other Unspecified Configuration";
            mapDistributionCounter[title] = (mapDistributionCounter[title] || 0) + 1;
        });

        const sortedDistributionArray = Object.keys(mapDistributionCounter).map(key => {
            return { name: key, count: mapDistributionCounter[key] };
        }).sort((a, b) => b.count - a.count).slice(0, 4);

        let html = '';
        sortedDistributionArray.forEach(item => {
            html += `
                <div class="info-item">
                    <span class="info-label" style="font-weight:500; color:#4A5568;">${this.escapeHtml(item.name)}</span>
                    <span class="info-value" style="background:#EBF8FF; color:#2B6CB0; padding:2px 8px; border-radius:12px; font-weight:700;">${item.count}</span>
                </div>
            `;
        });

        container.innerHTML = html;
    },

    refreshData: async function() {
        if (typeof Utils !== 'undefined' && Utils.showNotification) {
            Utils.showNotification('Refreshing ledger synchronization tables...', 'info');
        }
        const userData = JSON.parse(localStorage.getItem('issuer_user') || '{}');
        if (userData.did) {
            await this.fetchRealTimeData(userData.did);
            if (typeof Utils !== 'undefined' && Utils.showNotification) {
                Utils.showNotification('Data refreshed successfully', 'success');
            }
        }
    },

    exportData: function() {
        if (this.activeRecords.length === 0) {
            alert("No transactional data records found to build an export context package.");
            return;
        }
        if (typeof Utils !== 'undefined' && Utils.showNotification) {
            Utils.showNotification('Compiling signed file distribution architecture arrays...', 'info');
        }
        
        setTimeout(() => {
            const dataStr = JSON.stringify(this.activeRecords, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
            const exportFileDefaultName = 'anchor-ledger-export-' + new Date().toISOString().split('T')[0] + '.json';
            
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.click();
        }, 500);
    }
};

window.Dashboard = Dashboard;