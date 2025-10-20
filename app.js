const appState = new Map()

const MOCK_BALANCE = 1250
const MOCK_STAKED = 500
const MOCK_VOTING_POWER = 2.4
const MOCK_LEVEL = 5
const MOCK_EXP = 750
const MOCK_STREAK = 7
const VLID_SYMBOL = '߇'

function init() {
  appState.set('currentTab', 'dashboard')
  appState.set('currentSubview', null)
  appState.set('authenticated', false)
  
  setupEventListeners()
  checkAuthState()
}

function checkAuthState() {
  if (isWalletExists()) {
    showUnlockScreen()
  } else {
    showCreateImportScreen()
  }
}

function isWalletExists() {
  return localStorage.getItem('encrypted_vault') !== null
}

function showCreateImportScreen() {
  document.getElementById('unlock-form').classList.add('hidden')
  document.getElementById('create-wallet-btn').classList.remove('hidden')
  document.getElementById('import-wallet-btn').classList.remove('hidden')
}

function showUnlockScreen() {
  document.getElementById('create-wallet-btn').classList.add('hidden')
  document.getElementById('import-wallet-btn').classList.add('hidden')
  document.getElementById('unlock-form').classList.remove('hidden')
}

function setupEventListeners() {
  document.getElementById('create-wallet-btn').addEventListener('click', handleCreateWallet)
  document.getElementById('import-wallet-btn').addEventListener('click', handleImportWallet)
  document.getElementById('unlock-btn').addEventListener('click', handleUnlock)
  document.getElementById('lock-btn').addEventListener('click', handleLock)
  document.getElementById('back-btn').addEventListener('click', handleBack)
  
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = e.target.dataset.tab
      navigateToTab(tab)
    })
  })
}

async function handleCreateWallet() {
  const password = prompt('Enter a strong password (min 8 characters):')
  if (!password || password.length < 8) {
    alert('Password must be at least 8 characters')
    return
  }
  
  const confirmPassword = prompt('Confirm password:')
  if (password !== confirmPassword) {
    alert('Passwords do not match')
    return
  }
  
  const seed = await generateSeedPhrase()
  encryptAndStore(seed, password)
  showSeedPhraseModal(seed)
}

function showSeedPhraseModal(seed) {
  const modal = document.getElementById('modal-overlay')
  const content = document.getElementById('modal-content')
  
  content.innerHTML = `
    <h2>Save Your Seed Phrase</h2>
    <p style="color: var(--warning); margin: 1rem 0;">
      Write these words down on paper. This is the ONLY way to recover your wallet.
    </p>
    <div style="background: var(--bg-card-black); color: var(--text-on-dark); padding: 1rem; border-radius: 8px; margin: 1rem 0; word-break: break-word;">
      <code>${seed}</code>
    </div>
    <label style="display: flex; align-items: center; gap: 0.5rem; margin: 1rem 0;">
      <input type="checkbox" id="confirm-saved">
      I have written down my seed phrase
    </label>
    <button id="confirm-seed-btn" class="primary-btn" disabled>Continue</button>
  `
  
  modal.classList.remove('hidden')
  
  document.getElementById('confirm-saved').addEventListener('change', (e) => {
    document.getElementById('confirm-seed-btn').disabled = !e.target.checked
  })
  
  document.getElementById('confirm-seed-btn').addEventListener('click', () => {
    modal.classList.add('hidden')
    enterWallet()
  })
}

function handleImportWallet() {
  const modal = document.getElementById('modal-overlay')
  const content = document.getElementById('modal-content')
  
  content.innerHTML = `
    <h2>Import Wallet</h2>
    <textarea id="seed-input" placeholder="Enter your 12 or 24 word seed phrase" rows="4"></textarea>
    <input type="password" id="import-password" placeholder="Set a password">
    <input type="password" id="import-password-confirm" placeholder="Confirm password">
    <button id="import-confirm-btn" class="primary-btn">Import Wallet</button>
    <button id="import-cancel-btn" class="secondary-btn">Cancel</button>
  `
  
  modal.classList.remove('hidden')
  
  document.getElementById('import-confirm-btn').addEventListener('click', () => {
    const seed = document.getElementById('seed-input').value.trim()
    const password = document.getElementById('import-password').value
    const confirmPassword = document.getElementById('import-password-confirm').value
    
    if (!seed) {
      alert('Please enter your seed phrase')
      return
    }
    
    const words = seed.split(/\s+/)
    if (words.length !== 12 && words.length !== 24) {
      alert('Invalid seed phrase. Must be 12 or 24 words.')
      return
    }
    
    if (password.length < 8) {
      alert('Password must be at least 8 characters')
      return
    }
    
    if (password !== confirmPassword) {
      alert('Passwords do not match')
      return
    }
    
    encryptAndStore(seed, password)
    modal.classList.add('hidden')
    enterWallet()
  })
  
  document.getElementById('import-cancel-btn').addEventListener('click', () => {
    modal.classList.add('hidden')
  })
}

function handleUnlock() {
  const password = document.getElementById('password-input').value
  
  const encrypted = localStorage.getItem('encrypted_vault')
  if (!encrypted) {
    alert('No wallet found')
    return
  }
  
  try {
    const decrypted = simpleDecrypt(encrypted, password)
    if (!decrypted) {
      alert('Invalid password')
      return
    }
    enterWallet()
  } catch (err) {
    alert('Invalid password')
  }
}

function enterWallet() {
  appState.set('authenticated', true)
  document.getElementById('auth-screen').classList.remove('active')
  document.getElementById('wallet-screen').classList.add('active')
  
  navigateToTab('dashboard')
}

function handleLock() {
  appState.set('authenticated', false)
  appState.set('currentTab', 'dashboard')
  appState.set('currentSubview', null)
  
  document.getElementById('wallet-screen').classList.remove('active')
  document.getElementById('auth-screen').classList.add('active')
  document.getElementById('password-input').value = ''
  
  checkAuthState()
}

function navigateToTab(tab) {
  appState.set('currentTab', tab)
  appState.set('currentSubview', null)
  
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active')
    if (btn.dataset.tab === tab) {
      btn.classList.add('active')
    }
  })
  
  document.getElementById('back-btn').classList.add('hidden')
  document.getElementById('left-panel').classList.add('hidden')
  
  const mainContent = document.getElementById('main-content')
  
  switch(tab) {
    case 'dashboard':
      mainContent.innerHTML = renderDashboard()
      break
    case 'assets':
      showLeftPanel(['Tokens', 'NFTs', 'Portfolio', 'Transactions'])
      mainContent.innerHTML = renderAssets('tokens')
      break
    case 'voting':
      showLeftPanel(['Proposals', 'Staking', 'History'])
      mainContent.innerHTML = renderVoting('proposals')
      break
    case 'account':
      showLeftPanel(['Profile', 'Quests', 'Settings'])
      mainContent.innerHTML = renderAccount('profile')
      break
    case 'dapps':
      mainContent.innerHTML = renderDapps()
      break
  }
}

function showLeftPanel(options) {
  const leftPanel = document.getElementById('left-panel')
  leftPanel.classList.remove('hidden')
  document.getElementById('back-btn').classList.remove('hidden')
  
  leftPanel.innerHTML = options.map((option, index) => `
    <button class="panel-btn ${index === 0 ? 'active' : ''}" data-subview="${option.toLowerCase()}">
      ${option}
    </button>
  `).join('')
  
  leftPanel.querySelectorAll('.panel-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      handleSubviewChange(e.target.dataset.subview)
    })
  })
}

function handleSubviewChange(subview) {
  appState.set('currentSubview', subview)
  
  document.querySelectorAll('.panel-btn').forEach(btn => {
    btn.classList.remove('active')
    if (btn.dataset.subview === subview) {
      btn.classList.add('active')
    }
  })
  
  const currentTab = appState.get('currentTab')
  const mainContent = document.getElementById('main-content')
  
  switch(currentTab) {
    case 'assets':
      mainContent.innerHTML = renderAssets(subview)
      break
    case 'voting':
      mainContent.innerHTML = renderVoting(subview)
      break
    case 'account':
      mainContent.innerHTML = renderAccount(subview)
      break
  }
}

function handleBack() {
  navigateToTab('dashboard')
}

function renderDashboard() {
  return `
    <div class="balance-display">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; padding: 0 2rem; margin-bottom: 0.5rem;">
        <div>
          <div style="color: var(--text-on-dark); opacity: 0.7; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 0.5rem;">Account</div>
          <select style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: var(--text-on-dark); padding: 0.5rem 1rem; border-radius: 6px; font-size: 0.875rem; cursor: pointer; min-width: 180px;">
            <option>Main Wallet</option>
            <option disabled>──────────</option>
            <option>+ Add Wallet</option>
          </select>
        </div>
        <div style="text-align: right;">
          <div style="color: var(--text-on-dark); opacity: 0.7; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 0.5rem;">Alias</div>
          <div style="color: var(--text-on-dark); font-size: 0.875rem; font-weight: 600; padding: 0.5rem 0;">$youralias</div>
        </div>
      </div>
      
      <div class="balance-amount" style="margin: 1rem 0 0.5rem 0;">${MOCK_BALANCE.toLocaleString()} ${VLID_SYMBOL}</div>
      <div class="balance-label">Total Balance</div>
      
      <div class="quick-actions">
        <button class="action-btn" onclick="alert('Send feature coming')">Send</button>
        <button class="action-btn" onclick="alert('Receive feature coming')">Receive</button>
        <button class="action-btn" onclick="alert('Stake feature coming')">Stake</button>
      </div>
    </div>
    
    <div style="max-width: 1200px; margin: 0 auto;">
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
        <div class="stat-card">
          <div class="stat-label">Voting Power</div>
          <div class="stat-value">${MOCK_VOTING_POWER.toFixed(2)}x</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-label">Level</div>
          <div class="stat-value">
            <span class="level-badge">Level ${MOCK_LEVEL}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${(MOCK_EXP / calculateExpToNext(MOCK_LEVEL)) * 100}%"></div>
          </div>
          <div class="stat-label">${MOCK_EXP} / ${calculateExpToNext(MOCK_LEVEL)} EXP</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-label">Staked Amount</div>
          <div class="stat-value">${MOCK_STAKED.toLocaleString()} ${VLID_SYMBOL}</div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1);">
            <div>
              <div class="stat-label" style="margin-bottom: 0.25rem;">Epoch Ends</div>
              <div style="color: var(--text-on-dark); font-size: 0.875rem; font-weight: 600;">6:00 hrs</div>
            </div>
            <div style="text-align: right;">
              <div class="stat-label" style="margin-bottom: 0.25rem;">Est. Rewards (Yearly)</div>
              <div style="color: var(--accent); font-size: 0.875rem; font-weight: 600;">+${(MOCK_STAKED * 0.12).toFixed(0)} ${VLID_SYMBOL}</div>
            </div>
          </div>
        </div>
      </div>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <div class="stat-card" style="padding: 2rem;">
          <h3 style="margin-bottom: 1.5rem; color: var(--text-on-dark);">Token Swap</h3>
          <div style="text-align: center; padding: 2rem 0; color: var(--text-on-dark); opacity: 0.6;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔄</div>
            <div>Coming Soon</div>
          </div>
        </div>
        
        <div class="stat-card" style="padding: 2rem;">
          <h3 style="margin-bottom: 1.5rem; color: var(--text-on-dark);">Price Chart</h3>
          <div style="text-align: center; padding: 2rem 0; color: var(--text-on-dark); opacity: 0.6;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">📈</div>
            <div>Coming Soon</div>
          </div>
        </div>
      </div>
    </div>
  `
}

function renderAssets(subview) {
  if (subview === 'tokens') {
    return `
      <h2>Token Balances</h2>
      <div style="margin-top: 2rem;">
        <div class="stat-card" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
          <div>
            <div style="font-weight: 600; font-size: 1.125rem; color: var(--text-on-dark);">${VLID_SYMBOL}Lid</div>
            <div class="stat-label">USD</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 600; font-size: 1.125rem; color: var(--text-on-dark);">${MOCK_BALANCE.toLocaleString()} ${VLID_SYMBOL}</div>
            <div class="stat-label">$${(MOCK_BALANCE * 1.5).toFixed(2)}</div>
          </div>
        </div>
        
        <div style="background: var(--bg-card-green); border-radius: 12px; padding: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-weight: 600; font-size: 1.125rem; color: var(--text-on-dark);">MEME</div>
            <div style="color: var(--text-on-dark); opacity: 0.7; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px; margin-top: 0.25rem;">USD</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 600; font-size: 1.125rem; color: var(--text-on-dark);">50,000</div>
            <div style="color: var(--text-on-dark); opacity: 0.7; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px; margin-top: 0.25rem;">$250.00</div>
          </div>
        </div>
      </div>
    `
  }
  return `<h2>${subview}</h2><p>Coming soon</p>`
}

function renderVoting(subview) {
  if (subview === 'proposals') {
    return `
      <h2>Active Proposals</h2>
      <div class="stat-card" style="margin-top: 2rem;">
        <h3 style="color: var(--text-on-dark);">Proposal #42: Dev Fund Distribution</h3>
        <p style="color: var(--text-on-dark); opacity: 0.8; margin: 1rem 0;">Allocate 50,000 ${VLID_SYMBOL} for Q4 development.</p>
        <div style="display: flex; gap: 0.5rem;">
          <button class="action-btn" onclick="alert('Voted Yes')">Vote Yes</button>
          <button class="action-btn" onclick="alert('Voted No')">Vote No</button>
        </div>
      </div>
    `
  }
  return `<h2>${subview}</h2><p>Coming soon</p>`
}

function renderAccount(subview) {
  if (subview === 'profile') {
    return `
      <h2>Profile</h2>
      <div class="stat-card" style="margin-top: 2rem; text-align: center;">
        <div class="level-badge" style="font-size: 1.25rem;">Level ${MOCK_LEVEL}</div>
        <div class="progress-bar" style="margin: 1.5rem 0;">
          <div class="progress-fill" style="width: ${(MOCK_EXP / calculateExpToNext(MOCK_LEVEL)) * 100}%"></div>
        </div>
        <div class="stat-label">${MOCK_EXP} / ${calculateExpToNext(MOCK_LEVEL)} EXP</div>
      </div>
    `
  }
  
  if (subview === 'quests') {
    return `
      <h2>Login Streak</h2>
      <div class="stat-card" style="margin-top: 2rem; text-align: center;">
        <div class="stat-value" style="font-size: 2rem;">🔥 ${MOCK_STREAK} days</div>
        <div class="stat-label">Active Streak</div>
      </div>
    `
  }
  
  return `<h2>${subview}</h2><p>Coming soon</p>`
}

function renderDapps() {
  return `
    <h2>Connected DApps</h2>
    <div style="text-align: center; padding: 3rem; color: var(--text-secondary);">
      <div style="font-size: 3rem;">🔌</div>
      <div style="font-size: 1.25rem; margin-top: 1rem;">No DApps Connected</div>
    </div>
  `
}

function calculateExpToNext(level) {
  return (level + 1) * 200
}

async function generateSeedPhrase() {
  const response = await fetch('wordlist.txt')
  const text = await response.text()
  const words = text.trim().split('\n')
  
  const phrase = []
  const used = new Set()
  
  while (phrase.length < 24) {
    const index = Math.floor(Math.random() * words.length)
    const word = words[index]
    if (!used.has(word)) {
      phrase.push(word)
      used.add(word)
    }
  }
  
  return phrase.join(' ')
}

function encryptAndStore(seed, password) {
  const encrypted = btoa(seed + ':::' + password)
  localStorage.setItem('encrypted_vault', encrypted)
}

function simpleDecrypt(encrypted, password) {
  const decrypted = atob(encrypted)
  const parts = decrypted.split(':::')
  if (parts[1] === password) {
    return parts[0]
  }
  return null
}

document.addEventListener('DOMContentLoaded', init)
