class ExpenseSplitter {
    constructor() {
        this.people = 2;
        this.data = JSON.parse(localStorage.getItem('expenseData')) || {};
        this.init();
    }

    init() {
        this.bindEvents();
        this.updatePeopleInputs();
        this.loadSavedData();
    }

    bindEvents() {
        document.getElementById('expenseAmount').addEventListener('input', () => this.calculate());
        document.querySelectorAll('input[name="splitType"]').forEach(radio => {
            radio.addEventListener('change', () => {
                this.toggleSplitType();
                this.calculate();
            });
        });
        document.getElementById('decreasePeople').addEventListener('click', () => this.changePeople(-1));
        document.getElementById('increasePeople').addEventListener('click', () => this.changePeople(1));
        document.getElementById('numPeople').addEventListener('change', (e) => {
            const num = Math.max(1, Math.min(20, parseInt(e.target.value)));
            this.setPeople(num);
        });
        document.getElementById('calculateBtn').addEventListener('click', () => this.calculate());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAll());
        
        // Recalculate when share amounts change
        document.addEventListener('input', (e) => {
            if (e.target.classList.contains('share-amount')) {
                this.calculate();
            }
        });
    }

    toggleSplitType() {
        const isCustom = document.querySelector('input[name="splitType"]:checked').value === 'custom';
        document.getElementById('participantsSection').style.display = isCustom ? 'block' : 'none';
    }

    changePeople(delta) {
        const newCount = Math.max(1, Math.min(20, this.people + delta));
        this.setPeople(newCount);
    }

    setPeople(count) {
        this.people = count;
        document.getElementById('numPeople').value = count;
        this.updatePeopleInputs();
        this.calculate();
    }

    updatePeopleInputs() {
        const container = document.getElementById('peopleList');
        container.innerHTML = '';

        for (let i = 0; i < this.people; i++) {
            const personDiv = document.createElement('div');
            personDiv.className = 'person-input';
            personDiv.innerHTML = `
                <input type="text" placeholder="Person ${i + 1}" value="${this.data.names?.[i] || ''}" maxlength="20">
                <input type="number" placeholder="₹0.00" step="0.01" class="share-amount" value="${this.data.shares?.[i] || ''}">
            `;
            container.appendChild(personDiv);
        }
    }

    calculate() {
        const amount = parseFloat(document.getElementById('expenseAmount').value) || 0;
        const isCustom = document.querySelector('input[name="splitType"]:checked').value === 'custom';
        
        if (amount <= 0) {
            this.hideResults();
            return;
        }

        const names = [];
        const shares = [];
        
        if (isCustom) {
            // Custom shares
            const inputs = document.querySelectorAll('.person-input');
            let totalShares = 0;
            
            inputs.forEach((inputDiv, index) => {
                const name = inputDiv.querySelector('input[type="text"]').value.trim() || `Person ${index + 1}`;
                const share = parseFloat(inputDiv.querySelector('.share-amount').value) || 0;
                names.push(name);
                shares.push(share);
                totalShares += share;
            });

            if (totalShares === 0) {
                this.hideResults();
                return;
            }

            // Normalize shares to total amount
            const results = shares.map((share, index) => ({
                name: names[index],
                share: share,
                amount: (share / totalShares) * amount
            }));

            this.showResults(results, amount);
        } else {
            // Equal split
            const inputs = document.querySelectorAll('.person-input');
            inputs.forEach((inputDiv, index) => {
                const name = inputDiv.querySelector('input[type="text"]').value.trim() || `Person ${index + 1}`;
                names.push(name);
            });

            const perPerson = amount / this.people;
            const results = names.map(name => ({
                name,
                share: 1,
                amount: perPerson
            }));

            this.showResults(results, amount);
        }
    }

    showResults(results, totalAmount) {
        document.getElementById('resultsSection').style.display = 'block';
        
        // Save data
        this.data = {
            amount: totalAmount,
            names: results.map(r => r.name),
            shares: results.map(r => r.share),
            type: document.querySelector('input[name="splitType"]:checked').value
        };
        localStorage.setItem('expenseData', JSON.stringify(this.data));

        // Update summary
        document.getElementById('totalDisplay').textContent = `₹${totalAmount.toFixed(2)}`;
        document.getElementById('peopleCount').textContent = results.length;

        // Update results list
        const resultsList = document.getElementById('resultsList');
        resultsList.innerHTML = results.map(result => `
            <div class="result-item">
                <div class="person-name">${result.name}</div>
                <div class="person-share">₹${result.share.toFixed(2)}</div>
                <div class="person-owe">₹${result.amount.toFixed(2)}</div>
            </div>
        `).join('');

        // Update total owed
        const avgAmount = totalAmount / results.length;
        document.getElementById('totalOwed').textContent = `₹${avgAmount.toFixed(2)} each`;
    }

    hideResults() {
        document.getElementById('resultsSection').style.display = 'none';
    }

    clearAll() {
        document.getElementById('expenseAmount').value = '';
        document.querySelector('input[name="splitType"][value="equal"]').checked = true;
        this.people = 2;
        this.updatePeopleInputs();
        this.hideResults();
        localStorage.removeItem('expenseData');
    }

    loadSavedData() {
        if (this.data.amount) {
            document.getElementById('expenseAmount').value = this.data.amount.toFixed(2);
            document.querySelector(`input[name="splitType"][value="${this.data.type}"]`).checked = true;
            this.people = this.data.names?.length || 2;
            document.getElementById('numPeople').value = this.people;
            this.updatePeopleInputs();
            this.calculate();
        }
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    window.expenseSplitter = new ExpenseSplitter();
});

// Auto-save names as user types
document.addEventListener('input', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.placeholder.includes('Person')) {
        const inputs = document.querySelectorAll('.person-input');
        const names = Array.from(inputs).map(input => 
            input.querySelector('input[type="text"]').value.trim() || `Person ${input.querySelector('input[type="text"]').closest('.person-input').dataset.index || 0}`
        );
        expenseSplitter.data.names = names;
        localStorage.setItem('expenseData', JSON.stringify(expenseSplitter.data));
    }
});
