// Global Application State
class EcoNaijaApp {
  constructor() {
    this.currentCitizen = null
    this.citizens = []
    this.collections = []
    this.activities = []
    this.recyclingData = []
    this.rewards = []
    this.init()
  }

  init() {
    this.loadDataFromStorage()
    this.setupEventListeners()
    this.checkAuthStatus()
    this.updateLandingStats()
  }

  // Data Management
  loadDataFromStorage() {
    this.citizens = JSON.parse(localStorage.getItem("econaija_citizens") || "[]")
    this.collections = JSON.parse(localStorage.getItem("econaija_collections") || "[]")
    this.activities = JSON.parse(localStorage.getItem("econaija_activities") || "[]")
    this.recyclingData = JSON.parse(localStorage.getItem("econaija_recycling") || "[]")
    this.rewards = JSON.parse(localStorage.getItem("econaija_rewards") || "[]")

    const currentCitizenId = localStorage.getItem("econaija_current_citizen")
    if (currentCitizenId) {
      this.currentCitizen = this.citizens.find((c) => c.id === currentCitizenId)
    }
  }

  saveDataToStorage() {
    localStorage.setItem("econaija_citizens", JSON.stringify(this.citizens))
    localStorage.setItem("econaija_collections", JSON.stringify(this.collections))
    localStorage.setItem("econaija_activities", JSON.stringify(this.activities))
    localStorage.setItem("econaija_recycling", JSON.stringify(this.recyclingData))
    localStorage.setItem("econaija_rewards", JSON.stringify(this.rewards))

    if (this.currentCitizen) {
      localStorage.setItem("econaija_current_citizen", this.currentCitizen.id)
    } else {
      localStorage.removeItem("econaija_current_citizen")
    }
  }

  // Event Listeners Setup
  setupEventListeners() {
    // Authentication forms
    const loginForm = document.getElementById("citizenLoginForm")
    const signupForm = document.getElementById("citizenSignupForm")

    if (loginForm) {
      loginForm.addEventListener("submit", (e) => this.handleLogin(e))
    }

    if (signupForm) {
      signupForm.addEventListener("submit", (e) => this.handleSignup(e))
    }

    // Mobile menu toggle
    const hamburger = document.querySelector(".hamburger")
    const navMenu = document.querySelector(".nav-menu")

    if (hamburger && navMenu) {
      hamburger.addEventListener("click", () => {
        hamburger.classList.toggle("active")
        navMenu.classList.toggle("active")
      })
    }

    // Close modals when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target.classList.contains("auth-modal")) {
        this.closeAuthModal()
      }
    })

    // Navigation links smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        e.preventDefault()
        const target = document.querySelector(anchor.getAttribute("href"))
        if (target) {
          target.scrollIntoView({ behavior: "smooth" })
        }
      })
    })
  }

  // Authentication Status Check
  checkAuthStatus() {
    if (this.currentCitizen) {
      this.showCitizenDashboard()
    } else {
      this.showLandingPage()
    }
  }

  // Authentication Methods
  showAuthModal(type) {
    const modal = document.getElementById("authModal")
    if (modal) {
      modal.style.display = "block"
      this.switchAuthForm(type)
    }
  }

  closeAuthModal() {
    const modal = document.getElementById("authModal")
    if (modal) {
      modal.style.display = "none"
    }
  }

  switchAuthForm(type) {
    const loginForm = document.getElementById("loginForm")
    const signupForm = document.getElementById("signupForm")

    if (loginForm && signupForm) {
      if (type === "login") {
        loginForm.classList.add("active")
        signupForm.classList.remove("active")
      } else {
        signupForm.classList.add("active")
        loginForm.classList.remove("active")
      }
    }
  }

  handleLogin(e) {
    e.preventDefault()

    const emailInput = document.getElementById("loginEmail")
    const passwordInput = document.getElementById("loginPassword")

    if (!emailInput || !passwordInput) {
      this.showNotification("Login form elements not found", "error")
      return
    }

    const email = emailInput.value.trim()
    const password = passwordInput.value

    // Find citizen
    const citizen = this.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase())

    if (!citizen) {
      this.showNotification("No account found with this email address", "error")
      return
    }

    if (citizen.password !== password) {
      this.showNotification("Incorrect password", "error")
      return
    }

    // Update last login
    citizen.lastLogin = new Date().toISOString()
    this.currentCitizen = citizen
    this.saveDataToStorage()

    // Add login activity
    this.addActivity(citizen.id, "login", "Logged into EcoNaija dashboard")

    this.closeAuthModal()
    this.showCitizenDashboard()
    this.showNotification(`Welcome back, ${citizen.firstName}!`, "success")
  }

  handleSignup(e) {
    e.preventDefault()

    const formData = {
      firstName: this.getInputValue("signupFirstName"),
      lastName: this.getInputValue("signupLastName"),
      email: this.getInputValue("signupEmail").toLowerCase(),
      phone: this.getInputValue("signupPhone"),
      state: this.getInputValue("signupState"),
      city: this.getInputValue("signupCity"),
      address: this.getInputValue("signupAddress"),
      password: this.getInputValue("signupPassword"),
      confirmPassword: this.getInputValue("signupConfirmPassword"),
    }

    // Validation
    if (!this.validateSignupForm(formData)) {
      return
    }

    // Check if email already exists
    if (this.citizens.find((c) => c.email === formData.email)) {
      this.showNotification("An account with this email already exists", "error")
      return
    }

    // Create new citizen
    const newCitizen = {
      id: this.generateId(),
      ...formData,
      joinDate: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      ecoPoints: 100, // Welcome bonus
      level: 1,
      totalWasteGenerated: 0,
      totalWasteRecycled: 0,
      carbonSaved: 0,
      collectionsCount: 0,
      recyclingStreak: 0,
      achievements: ["welcome"],
      preferences: {
        notifications: true,
        emailUpdates: true,
        collectionReminders: true,
      },
    }

    delete newCitizen.confirmPassword // Remove confirm password

    this.citizens.push(newCitizen)
    this.currentCitizen = newCitizen
    this.saveDataToStorage()

    // Add welcome activity
    this.addActivity(newCitizen.id, "signup", "Joined EcoNaija community")
    this.addActivity(newCitizen.id, "points", "Earned 100 welcome bonus EcoPoints")

    this.closeAuthModal()
    this.showCitizenDashboard()
    this.showNotification(
      `Welcome to EcoNaija, ${newCitizen.firstName}! Your account has been created successfully.`,
      "success",
    )
  }

  getInputValue(id) {
    const element = document.getElementById(id)
    return element ? element.value.trim() : ""
  }

  validateSignupForm(data) {
    if (!data.firstName || !data.lastName) {
      this.showNotification("Please enter your full name", "error")
      return false
    }

    if (!this.isValidEmail(data.email)) {
      this.showNotification("Please enter a valid email address", "error")
      return false
    }

    if (!data.phone || data.phone.length < 10) {
      this.showNotification("Please enter a valid phone number", "error")
      return false
    }

    if (!data.state || !data.city) {
      this.showNotification("Please select your state and city", "error")
      return false
    }

    if (!data.address) {
      this.showNotification("Please enter your address", "error")
      return false
    }

    if (data.password.length < 6) {
      this.showNotification("Password must be at least 6 characters long", "error")
      return false
    }

    if (data.password !== data.confirmPassword) {
      this.showNotification("Passwords do not match", "error")
      return false
    }

    return true
  }

  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  // Dashboard Methods
  showLandingPage() {
    const authSection = document.getElementById("authSection")
    const dashboard = document.getElementById("citizenDashboard")

    if (authSection) authSection.style.display = "block"
    if (dashboard) dashboard.style.display = "none"
  }

  showCitizenDashboard() {
    if (!this.currentCitizen) {
      this.showLandingPage()
      return
    }

    const authSection = document.getElementById("authSection")
    const dashboard = document.getElementById("citizenDashboard")

    if (authSection) authSection.style.display = "none"
    if (dashboard) dashboard.style.display = "block"

    this.updateDashboardHeader()
    this.loadDashboardContent()
    this.showTab("overview")
  }

  updateDashboardHeader() {
    const citizen = this.currentCitizen
    if (!citizen) return

    this.setElementText("citizenWelcome", `Welcome back, ${citizen.firstName}!`)
    this.setElementText("citizenLocation", `${citizen.city}, ${citizen.state}`)
    this.setElementText("headerEcoPoints", citizen.ecoPoints || 0)
    this.setElementText("headerLevel", citizen.level || 1)
    this.setElementText("userMenuName", citizen.firstName)
  }

  setElementText(id, text) {
    const element = document.getElementById(id)
    if (element) {
      element.textContent = text
    }
  }

  loadDashboardContent() {
    this.loadOverviewTab()
    this.loadCollectionTab()
    this.loadRecyclingTab()
    this.loadRewardsTab()
    this.loadReportsTab()
    this.loadEducationTab()
    this.loadProfileTab()
    this.loadSettingsTab()
    this.loadHelpTab()
  }

  // Tab Management
  showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll(".tab-content").forEach((tab) => {
      tab.classList.remove("active")
    })

    // Remove active class from nav tabs
    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.classList.remove("active")
    })

    // Show selected tab
    const targetTab = document.getElementById(tabName)
    if (targetTab) {
      targetTab.classList.add("active")
    }

    // Add active class to nav tab
    const navTab = document.querySelector(`[data-tab="${tabName}"]`)
    if (navTab) {
      navTab.classList.add("active")
    }

    // Load tab-specific content
    this.loadTabContent(tabName)
  }

  loadTabContent(tabName) {
    switch (tabName) {
      case "overview":
        this.updateOverviewStats()
        break
      case "collection":
        this.updateCollectionsList()
        break
      case "recycling":
        this.updateRecyclingStats()
        break
      case "rewards":
        this.updateRewardsList()
        break
      case "reports":
        this.updateReportsData()
        break
    }
  }

  // Overview Tab
  loadOverviewTab() {
    this.updateOverviewStats()
  }

  updateOverviewStats() {
    const citizen = this.currentCitizen
    if (!citizen) return

    this.setElementText("totalWasteGenerated", citizen.totalWasteGenerated || 0)
    this.setElementText("totalWasteRecycled", citizen.totalWasteRecycled || 0)
    this.setElementText("totalEcoPoints", citizen.ecoPoints || 0)
    this.setElementText("carbonSaved", citizen.carbonSaved || 0)

    this.updateRecentActivity()
    this.updateNextCollection()
  }

  updateRecentActivity() {
    const citizenActivities = this.activities
      .filter((a) => a.citizenId === this.currentCitizen.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5)

    const activityList = document.getElementById("recentActivityList")
    if (!activityList) return

    if (citizenActivities.length === 0) {
      activityList.innerHTML = '<p class="no-data">No recent activities</p>'
      return
    }

    activityList.innerHTML = citizenActivities
      .map(
        (activity) => `
      <div class="activity-item">
        <div class="activity-icon">
          <i class="fas fa-${this.getActivityIcon(activity.type)}"></i>
        </div>
        <div class="activity-details">
          <h4>${activity.title}</h4>
          <p>${activity.description}</p>
          <small>${this.formatDateTime(activity.timestamp)}</small>
        </div>
      </div>
    `,
      )
      .join("")
  }

  updateNextCollection() {
    const upcomingCollections = this.collections
      .filter((c) => c.citizenId === this.currentCitizen.id && c.status === "scheduled")
      .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate))

    const nextCollectionInfo = document.getElementById("nextCollectionInfo")
    if (!nextCollectionInfo) return

    if (upcomingCollections.length === 0) {
      nextCollectionInfo.innerHTML = `
        <p>No upcoming collections scheduled</p>
        <button class="btn btn-primary" onclick="app.showTab('collection')">Schedule Now</button>
      `
      return
    }

    const nextCollection = upcomingCollections[0]
    nextCollectionInfo.innerHTML = `
      <div class="collection-details">
        <h4>${nextCollection.wasteType} Collection</h4>
        <p><i class="fas fa-calendar"></i> ${this.formatDate(nextCollection.scheduledDate)}</p>
        <p><i class="fas fa-clock"></i> ${nextCollection.timeSlot}</p>
        <p><i class="fas fa-weight"></i> ${nextCollection.estimatedWeight}kg</p>
      </div>
    `
  }

  // Collection Tab
  loadCollectionTab() {
    const collectionTab = document.getElementById("collection")
    if (!collectionTab) return

    collectionTab.innerHTML = `
      <div class="tab-header">
        <h2>Waste Collection</h2>
        <p>Schedule doorstep waste collection services</p>
      </div>

      <div class="collection-form-container">
        <form id="collectionScheduleForm" class="collection-form">
          <h3>Schedule New Collection</h3>
          
          <div class="form-row">
            <div class="form-group">
              <label for="wasteType">Waste Type</label>
              <select id="wasteType" required>
                <option value="">Select waste type</option>
                <option value="organic">Organic Waste</option>
                <option value="plastic">Plastic</option>
                <option value="paper">Paper & Cardboard</option>
                <option value="metal">Metal</option>
                <option value="glass">Glass</option>
                <option value="electronic">Electronic Waste</option>
                <option value="mixed">Mixed Recyclables</option>
              </select>
            </div>
            <div class="form-group">
              <label for="estimatedWeight">Estimated Weight (kg)</label>
              <input type="number" id="estimatedWeight" min="1" max="100" required>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="scheduledDate">Preferred Date</label>
              <input type="date" id="scheduledDate" required>
            </div>
            <div class="form-group">
              <label for="timeSlot">Time Slot</label>
              <select id="timeSlot" required>
                <option value="">Select time</option>
                <option value="morning">Morning (8AM - 12PM)</option>
                <option value="afternoon">Afternoon (12PM - 4PM)</option>
                <option value="evening">Evening (4PM - 8PM)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="collectionAddress">Collection Address</label>
            <textarea id="collectionAddress" rows="3" placeholder="Enter specific pickup location details"></textarea>
          </div>

          <div class="form-group">
            <label for="specialInstructions">Special Instructions (Optional)</label>
            <textarea id="specialInstructions" rows="2" placeholder="Any special handling instructions"></textarea>
          </div>

          <button type="submit" class="btn btn-primary">Schedule Collection</button>
        </form>
      </div>

      <div class="collections-history">
        <h3>Your Collections</h3>
        <div id="collectionsHistoryList" class="collections-list">
          <!-- Collections will be populated here -->
        </div>
      </div>
    `

    // Add event listener for collection form
    const form = document.getElementById("collectionScheduleForm")
    if (form) {
      form.addEventListener("submit", (e) => this.handleCollectionSchedule(e))
    }

    // Set minimum date to today
    const dateInput = document.getElementById("scheduledDate")
    if (dateInput) {
      const today = new Date().toISOString().split("T")[0]
      dateInput.min = today
    }

    // Pre-fill address
    const addressInput = document.getElementById("collectionAddress")
    if (addressInput && this.currentCitizen.address) {
      addressInput.value = this.currentCitizen.address
    }

    this.updateCollectionsList()
  }

  handleCollectionSchedule(e) {
    e.preventDefault()

    const formData = {
      wasteType: this.getInputValue("wasteType"),
      estimatedWeight: Number.parseInt(this.getInputValue("estimatedWeight")),
      scheduledDate: this.getInputValue("scheduledDate"),
      timeSlot: this.getInputValue("timeSlot"),
      collectionAddress: this.getInputValue("collectionAddress"),
      specialInstructions: this.getInputValue("specialInstructions"),
    }

    // Create new collection
    const newCollection = {
      id: this.generateId(),
      citizenId: this.currentCitizen.id,
      ...formData,
      status: "scheduled",
      createdAt: new Date().toISOString(),
      estimatedCost: this.calculateCollectionCost(formData.wasteType, formData.estimatedWeight),
    }

    this.collections.push(newCollection)
    this.saveDataToStorage()

    // Add activity
    this.addActivity(
      this.currentCitizen.id,
      "collection",
      `Scheduled ${formData.wasteType} collection`,
      `${formData.estimatedWeight}kg scheduled for ${this.formatDate(formData.scheduledDate)}`,
    )

    // Award points
    this.awardPoints(10, "Collection scheduled")

    // Reset form
    const form = document.getElementById("collectionScheduleForm")
    if (form) {
      form.reset()
    }

    // Update collections list
    this.updateCollectionsList()

    this.showNotification("Collection scheduled successfully!", "success")
  }

  updateCollectionsList() {
    const citizenCollections = this.collections
      .filter((c) => c.citizenId === this.currentCitizen.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    const collectionsList = document.getElementById("collectionsHistoryList")
    if (!collectionsList) return

    if (citizenCollections.length === 0) {
      collectionsList.innerHTML = '<p class="no-data">No collections scheduled yet</p>'
      return
    }

    collectionsList.innerHTML = citizenCollections
      .map(
        (collection) => `
      <div class="collection-item ${collection.status}">
        <div class="collection-header">
          <h4>${collection.wasteType.charAt(0).toUpperCase() + collection.wasteType.slice(1)} Collection</h4>
          <span class="status-badge status-${collection.status}">${collection.status.toUpperCase()}</span>
        </div>
        <div class="collection-details">
          <p><i class="fas fa-weight"></i> ${collection.estimatedWeight}kg</p>
          <p><i class="fas fa-calendar"></i> ${this.formatDate(collection.scheduledDate)}</p>
          <p><i class="fas fa-clock"></i> ${collection.timeSlot}</p>
          <p><i class="fas fa-map-marker-alt"></i> ${collection.collectionAddress}</p>
          ${collection.specialInstructions ? `<p><i class="fas fa-info-circle"></i> ${collection.specialInstructions}</p>` : ""}
        </div>
        <div class="collection-actions">
          ${
            collection.status === "scheduled"
              ? `
            <button class="btn btn-secondary btn-sm" onclick="app.cancelCollection('${collection.id}')">Cancel</button>
            <button class="btn btn-primary btn-sm" onclick="app.rescheduleCollection('${collection.id}')">Reschedule</button>
          `
              : ""
          }
        </div>
      </div>
    `,
      )
      .join("")
  }

  calculateCollectionCost(wasteType, weight) {
    const baseCosts = {
      organic: 50,
      plastic: 75,
      paper: 60,
      metal: 100,
      glass: 80,
      electronic: 150,
      mixed: 70,
    }

    return (baseCosts[wasteType] || 70) + weight * 5
  }

  cancelCollection(collectionId) {
    const collection = this.collections.find((c) => c.id === collectionId)
    if (collection && collection.status === "scheduled") {
      collection.status = "cancelled"
      collection.cancelledAt = new Date().toISOString()

      this.addActivity(
        this.currentCitizen.id,
        "collection",
        "Collection cancelled",
        `${collection.wasteType} collection cancelled`,
      )

      this.saveDataToStorage()
      this.updateCollectionsList()
      this.showNotification("Collection cancelled successfully", "info")
    }
  }

  rescheduleCollection(collectionId) {
    this.showNotification("Reschedule feature coming soon!", "info")
  }

  // Recycling Tab
  loadRecyclingTab() {
    const recyclingTab = document.getElementById("recycling")
    if (!recyclingTab) return

    recyclingTab.innerHTML = `
      <div class="tab-header">
        <h2>Recycling Tracker</h2>
        <p>Track your recycling activities and environmental impact</p>
      </div>

      <div class="recycling-stats-grid">
        <div class="recycling-overview">
          <h3>This Month's Progress</h3>
          <div class="progress-cards">
            <div class="progress-card">
              <h4>Plastic</h4>
              <div class="progress-bar">
                <div class="progress" id="plasticProgress" style="width: 0%"></div>
              </div>
              <p><span id="plasticAmount">0</span>kg recycled</p>
            </div>
            <div class="progress-card">
              <h4>Paper</h4>
              <div class="progress-bar">
                <div class="progress" id="paperProgress" style="width: 0%"></div>
              </div>
              <p><span id="paperAmount">0</span>kg recycled</p>
            </div>
            <div class="progress-card">
              <h4>Metal</h4>
              <div class="progress-bar">
                <div class="progress" id="metalProgress" style="width: 0%"></div>
              </div>
              <p><span id="metalAmount">0</span>kg recycled</p>
            </div>
            <div class="progress-card">
              <h4>Glass</h4>
              <div class="progress-bar">
                <div class="progress" id="glassProgress" style="width: 0%"></div>
              </div>
              <p><span id="glassAmount">0</span>kg recycled</p>
            </div>
          </div>
        </div>

        <div class="log-recycling">
          <h3>Log Recycling Activity</h3>
          <form id="recyclingLogForm" class="recycling-form">
            <div class="form-group">
              <label for="recyclingType">Material Type</label>
              <select id="recyclingType" required>
                <option value="">Select material</option>
                <option value="plastic">Plastic</option>
                <option value="paper">Paper</option>
                <option value="metal">Metal</option>
                <option value="glass">Glass</option>
                <option value="organic">Organic</option>
              </select>
            </div>
            <div class="form-group">
              <label for="recyclingWeight">Weight (kg)</label>
              <input type="number" id="recyclingWeight" min="0.1" step="0.1" required>
            </div>
            <div class="form-group">
              <label for="recyclingLocation">Recycling Location</label>
              <select id="recyclingLocation" required>
                <option value="">Select location</option>
                <option value="home">Home Composting</option>
                <option value="center">Recycling Center</option>
                <option value="pickup">Collection Service</option>
                <option value="community">Community Program</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Log Activity</button>
          </form>
        </div>
      </div>

      <div class="recycling-centers">
        <h3>Nearby Recycling Centers</h3>
        <div id="recyclingCentersList" class="centers-list">
          <!-- Centers will be populated here -->
        </div>
      </div>

      <div class="recycling-history">
        <h3>Recent Recycling Activities</h3>
        <div id="recyclingHistoryList" class="recycling-list">
          <!-- History will be populated here -->
        </div>
      </div>
    `

    const form = document.getElementById("recyclingLogForm")
    if (form) {
      form.addEventListener("submit", (e) => this.handleRecyclingLog(e))
    }

    this.updateRecyclingStats()
    this.updateRecyclingCenters()
    this.updateRecyclingHistory()
  }

  handleRecyclingLog(e) {
    e.preventDefault()

    const formData = {
      type: this.getInputValue("recyclingType"),
      weight: Number.parseFloat(this.getInputValue("recyclingWeight")),
      location: this.getInputValue("recyclingLocation"),
    }

    const newRecycling = {
      id: this.generateId(),
      citizenId: this.currentCitizen.id,
      ...formData,
      timestamp: new Date().toISOString(),
      points: Math.floor(formData.weight * 10), // 10 points per kg
    }

    this.recyclingData.push(newRecycling)

    // Update citizen stats
    this.currentCitizen.totalWasteRecycled += formData.weight
    this.currentCitizen.carbonSaved += formData.weight * 2.3 // Approximate CO2 savings

    this.saveDataToStorage()

    // Add activity
    this.addActivity(
      this.currentCitizen.id,
      "recycling",
      "Material recycled",
      `${formData.weight}kg of ${formData.type} recycled at ${formData.location}`,
    )

    // Award points
    this.awardPoints(newRecycling.points, `Recycled ${formData.weight}kg of ${formData.type}`)

    // Reset form
    const form = document.getElementById("recyclingLogForm")
    if (form) {
      form.reset()
    }

    // Update displays
    this.updateRecyclingStats()
    this.updateRecyclingHistory()
    this.updateOverviewStats()

    this.showNotification(`Great job! You earned ${newRecycling.points} EcoPoints for recycling!`, "success")
  }

  updateRecyclingStats() {
    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()

    const monthlyRecycling = this.recyclingData.filter((r) => {
      const date = new Date(r.timestamp)
      return (
        r.citizenId === this.currentCitizen.id && date.getMonth() === currentMonth && date.getFullYear() === currentYear
      )
    })

    const stats = {
      plastic: 0,
      paper: 0,
      metal: 0,
      glass: 0,
    }

    monthlyRecycling.forEach((r) => {
      if (stats.hasOwnProperty(r.type)) {
        stats[r.type] += r.weight
      }
    })

    // Update progress bars and amounts
    Object.keys(stats).forEach((type) => {
      const amount = stats[type]
      const percentage = Math.min((amount / 10) * 100, 100) // Max 10kg per month for 100%

      const progressElement = document.getElementById(`${type}Progress`)
      const amountElement = document.getElementById(`${type}Amount`)

      if (progressElement) progressElement.style.width = `${percentage}%`
      if (amountElement) amountElement.textContent = amount.toFixed(1)
    })
  }

  updateRecyclingCenters() {
    const centers = this.getRecyclingCenters(this.currentCitizen.state)
    const centersList = document.getElementById("recyclingCentersList")
    if (!centersList) return

    centersList.innerHTML = centers
      .map(
        (center) => `
      <div class="center-item">
        <div class="center-info">
          <h4>${center.name}</h4>
          <p><i class="fas fa-map-marker-alt"></i> ${center.address}</p>
          <p><i class="fas fa-recycle"></i> Accepts: ${center.materials.join(", ")}</p>
          <p><i class="fas fa-clock"></i> ${center.hours}</p>
        </div>
        <div class="center-distance">
          <span>${center.distance}</span>
          <button class="btn btn-secondary btn-sm" onclick="app.getDirections('${center.name}')">
            <i class="fas fa-directions"></i> Directions
          </button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  updateRecyclingHistory() {
    const recentRecycling = this.recyclingData
      .filter((r) => r.citizenId === this.currentCitizen.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10)

    const historyList = document.getElementById("recyclingHistoryList")
    if (!historyList) return

    if (recentRecycling.length === 0) {
      historyList.innerHTML = '<p class="no-data">No recycling activities logged yet</p>'
      return
    }

    historyList.innerHTML = recentRecycling
      .map(
        (activity) => `
      <div class="recycling-item">
        <div class="recycling-icon">
          <i class="fas fa-recycle"></i>
        </div>
        <div class="recycling-details">
          <h4>${activity.type.charAt(0).toUpperCase() + activity.type.slice(1)} - ${activity.weight}kg</h4>
          <p><i class="fas fa-map-marker-alt"></i> ${activity.location}</p>
          <p><i class="fas fa-coins"></i> +${activity.points} EcoPoints</p>
          <small>${this.formatDateTime(activity.timestamp)}</small>
        </div>
      </div>
    `,
      )
      .join("")
  }

  getRecyclingCenters(state) {
    const centersByState = {
      Lagos: [
        {
          name: "Lagos Waste Management Authority",
          address: "Ijora, Lagos Island",
          materials: ["Plastic", "Paper", "Metal", "Glass"],
          hours: "8AM - 6PM (Mon-Sat)",
          distance: "2.5km",
        },
        {
          name: "Green Cycle Recycling Hub",
          address: "Victoria Island, Lagos",
          materials: ["Electronic", "Plastic", "Metal"],
          hours: "9AM - 5PM (Mon-Fri)",
          distance: "4.2km",
        },
      ],
      FCT: [
        {
          name: "Abuja Environmental Protection Board",
          address: "Garki District, Abuja",
          materials: ["Organic", "Paper", "Plastic"],
          hours: "8AM - 5PM (Mon-Sat)",
          distance: "3.1km",
        },
      ],
    }

    return (
      centersByState[state] || [
        {
          name: "Local Recycling Center",
          address: "City Center",
          materials: ["Plastic", "Paper", "Metal"],
          hours: "8AM - 5PM (Mon-Fri)",
          distance: "1.5km",
        },
      ]
    )
  }

  getDirections(centerName) {
    this.showNotification(`Opening directions to ${centerName}...`, "info")
  }

  // Rewards Tab
  loadRewardsTab() {
    const rewardsTab = document.getElementById("rewards")
    if (!rewardsTab) return

    rewardsTab.innerHTML = `
      <div class="tab-header">
        <h2>EcoRewards</h2>
        <p>Redeem your EcoPoints for amazing rewards</p>
      </div>

      <div class="rewards-summary">
        <div class="points-balance">
          <h3>Your EcoPoints Balance</h3>
          <div class="balance-display">
            <span class="points-amount">${this.currentCitizen.ecoPoints || 0}</span>
            <span class="points-label">EcoPoints</span>
          </div>
        </div>
        <div class="level-info">
          <h3>Your Level</h3>
          <div class="level-display">
            <span class="level-number">${this.currentCitizen.level || 1}</span>
            <span class="level-label">Eco Warrior</span>
          </div>
          <div class="level-progress">
            <div class="progress-bar">
              <div class="progress" style="width: ${this.getLevelProgress()}%"></div>
            </div>
            <p>${this.getPointsToNextLevel()} points to next level</p>
          </div>
        </div>
      </div>

      <div class="rewards-categories">
        <div class="category-tabs">
          <button class="category-tab active" onclick="app.showRewardCategory('vouchers')">Vouchers</button>
          <button class="category-tab" onclick="app.showRewardCategory('products')">Eco Products</button>
          <button class="category-tab" onclick="app.showRewardCategory('experiences')">Experiences</button>
          <button class="category-tab" onclick="app.showRewardCategory('donations')">Donations</button>
        </div>

        <div id="rewardsGrid" class="rewards-grid">
          <!-- Rewards will be populated here -->
        </div>
      </div>

      <div class="rewards-history">
        <h3>Redemption History</h3>
        <div id="rewardsHistoryList" class="rewards-history-list">
          <!-- History will be populated here -->
        </div>
      </div>
    `

    this.showRewardCategory("vouchers")
    this.updateRewardsHistory()
  }

  showRewardCategory(category) {
    // Update active tab
    document.querySelectorAll(".category-tab").forEach((tab) => {
      tab.classList.remove("active")
    })

    // Find the clicked tab and make it active
    const clickedTab = Array.from(document.querySelectorAll(".category-tab")).find((tab) =>
      tab.textContent.toLowerCase().includes(category.toLowerCase()),
    )
    if (clickedTab) {
      clickedTab.classList.add("active")
    }

    const rewards = this.getRewardsByCategory(category)
    const rewardsGrid = document.getElementById("rewardsGrid")
    if (!rewardsGrid) return

    rewardsGrid.innerHTML = rewards
      .map(
        (reward) => `
      <div class="reward-card ${this.currentCitizen.ecoPoints >= reward.points ? "affordable" : "expensive"}">
        <div class="reward-image">
          <i class="fas fa-${reward.icon}"></i>
        </div>
        <div class="reward-info">
          <h4>${reward.name}</h4>
          <p>${reward.description}</p>
          <div class="reward-cost">
            <span class="points-cost">${reward.points} EcoPoints</span>
          </div>
          <button class="btn ${this.currentCitizen.ecoPoints >= reward.points ? "btn-primary" : "btn-disabled"}" 
                  onclick="app.redeemReward('${reward.id}')"
                  ${this.currentCitizen.ecoPoints >= reward.points ? "" : "disabled"}>
            ${this.currentCitizen.ecoPoints >= reward.points ? "Redeem" : "Not Enough Points"}
          </button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  getRewardsByCategory(category) {
    const allRewards = {
      vouchers: [
        {
          id: "voucher_1",
          name: "Shoprite ₦1,000 Voucher",
          description: "Shopping voucher for Shoprite stores",
          points: 500,
          icon: "shopping-cart",
          category: "vouchers",
        },
        {
          id: "voucher_2",
          name: "Jumia ₦2,000 Voucher",
          description: "Online shopping voucher for Jumia",
          points: 1000,
          icon: "laptop",
          category: "vouchers",
        },
      ],
      products: [
        {
          id: "product_1",
          name: "Eco-Friendly Water Bottle",
          description: "Reusable stainless steel water bottle",
          points: 300,
          icon: "bottle-water",
          category: "products",
        },
        {
          id: "product_2",
          name: "Solar Power Bank",
          description: "Portable solar-powered charging device",
          points: 800,
          icon: "solar-panel",
          category: "products",
        },
      ],
      experiences: [
        {
          id: "exp_1",
          name: "Eco-Tourism Package",
          description: "Weekend eco-tourism experience",
          points: 2000,
          icon: "mountain",
          category: "experiences",
        },
      ],
      donations: [
        {
          id: "donation_1",
          name: "Plant a Tree",
          description: "Fund tree planting in Nigerian forests",
          points: 100,
          icon: "tree",
          category: "donations",
        },
      ],
    }

    return allRewards[category] || []
  }

  redeemReward(rewardId) {
    const allRewards = [
      ...this.getRewardsByCategory("vouchers"),
      ...this.getRewardsByCategory("products"),
      ...this.getRewardsByCategory("experiences"),
      ...this.getRewardsByCategory("donations"),
    ]

    const reward = allRewards.find((r) => r.id === rewardId)

    if (!reward) {
      this.showNotification("Reward not found", "error")
      return
    }

    if (this.currentCitizen.ecoPoints < reward.points) {
      this.showNotification("Insufficient EcoPoints", "error")
      return
    }

    // Deduct points
    this.currentCitizen.ecoPoints -= reward.points

    // Add to rewards history
    const redemption = {
      id: this.generateId(),
      citizenId: this.currentCitizen.id,
      rewardId: reward.id,
      rewardName: reward.name,
      pointsSpent: reward.points,
      timestamp: new Date().toISOString(),
      status: "pending",
    }

    this.rewards.push(redemption)
    this.saveDataToStorage()

    // Add activity
    this.addActivity(
      this.currentCitizen.id,
      "reward",
      "Reward redeemed",
      `Redeemed ${reward.name} for ${reward.points} EcoPoints`,
    )

    // Update displays
    this.updateDashboardHeader()
    this.updateRewardsHistory()
    this.showRewardCategory(reward.category)

    this.showNotification(`Successfully redeemed ${reward.name}! Check your email for details.`, "success")
  }

  updateRewardsList() {
    this.updateRewardsHistory()
  }

  updateRewardsHistory() {
    const citizenRewards = this.rewards
      .filter((r) => r.citizenId === this.currentCitizen.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))

    const historyList = document.getElementById("rewardsHistoryList")
    if (!historyList) return

    if (citizenRewards.length === 0) {
      historyList.innerHTML = '<p class="no-data">No rewards redeemed yet</p>'
      return
    }

    historyList.innerHTML = citizenRewards
      .map(
        (reward) => `
      <div class="reward-history-item">
        <div class="reward-details">
          <h4>${reward.rewardName}</h4>
          <p>${reward.pointsSpent} EcoPoints spent</p>
          <small>${this.formatDateTime(reward.timestamp)}</small>
        </div>
        <span class="status-badge status-${reward.status}">${reward.status.toUpperCase()}</span>
      </div>
    `,
      )
      .join("")
  }

  getLevelProgress() {
    const currentPoints = this.currentCitizen.ecoPoints || 0
    const currentLevel = this.currentCitizen.level || 1
    const pointsForCurrentLevel = (currentLevel - 1) * 1000
    const pointsForNextLevel = currentLevel * 1000

    return ((currentPoints - pointsForCurrentLevel) / (pointsForNextLevel - pointsForCurrentLevel)) * 100
  }

  getPointsToNextLevel() {
    const currentPoints = this.currentCitizen.ecoPoints || 0
    const currentLevel = this.currentCitizen.level || 1
    const pointsForNextLevel = currentLevel * 1000

    return Math.max(0, pointsForNextLevel - currentPoints)
  }

  // Reports Tab
  loadReportsTab() {
    const reportsTab = document.getElementById("reports")
    if (!reportsTab) return

    reportsTab.innerHTML = `
      <div class="tab-header">
        <h2>Environmental Impact Reports</h2>
        <p>Track your personal environmental contribution</p>
      </div>

      <div class="report-controls">
        <div class="period-selector">
          <label for="reportPeriod">Report Period:</label>
          <select id="reportPeriod" onchange="app.updateReportsData()">
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
            <option value="all">All Time</option>
          </select>
        </div>
        <button class="btn btn-primary" onclick="app.downloadReport()">
          <i class="fas fa-download"></i> Download Report
        </button>
      </div>

      <div class="reports-grid">
        <div class="report-summary">
          <h3>Summary Statistics</h3>
          <div class="summary-stats">
            <div class="summary-stat">
              <div class="stat-icon">
                <i class="fas fa-trash"></i>
              </div>
              <div class="stat-data">
                <h4 id="reportTotalWaste">0 kg</h4>
                <p>Total Waste Generated</p>
              </div>
            </div>
            <div class="summary-stat">
              <div class="stat-icon">
                <i class="fas fa-recycle"></i>
              </div>
              <div class="stat-data">
                <h4 id="reportTotalRecycled">0 kg</h4>
                <p>Total Recycled</p>
              </div>
            </div>
            <div class="summary-stat">
              <div class="stat-icon">
                <i class="fas fa-percentage"></i>
              </div>
              <div class="stat-data">
                <h4 id="reportRecyclingRate">0%</h4>
                <p>Recycling Rate</p>
              </div>
            </div>
            <div class="summary-stat">
              <div class="stat-icon">
                <i class="fas fa-leaf"></i>
              </div>
              <div class="stat-data">
                <h4 id="reportCarbonSaved">0 kg</h4>
                <p>CO₂ Saved</p>
              </div>
            </div>
          </div>
        </div>

        <div class="environmental-impact">
          <h3>Environmental Impact</h3>
          <div class="impact-metrics">
            <div class="impact-item">
              <i class="fas fa-tree"></i>
              <div>
                <h4 id="treesEquivalent">0</h4>
                <p>Trees Worth of CO₂ Saved</p>
              </div>
            </div>
            <div class="impact-item">
              <i class="fas fa-tint"></i>
              <div>
                <h4 id="waterSaved">0 L</h4>
                <p>Water Saved</p>
              </div>
            </div>
            <div class="impact-item">
              <i class="fas fa-bolt"></i>
              <div>
                <h4 id="energySaved">0 kWh</h4>
                <p>Energy Saved</p>
              </div>
            </div>
          </div>
        </div>

        <div class="monthly-trends">
          <h3>Monthly Trends</h3>
          <div id="trendsChart" class="trends-chart">
            <div class="chart-placeholder">
              <p>Monthly recycling trends would be displayed here</p>
              <div class="trend-bars">
                <div class="trend-bar" style="height: 60%"><span>Jan</span></div>
                <div class="trend-bar" style="height: 75%"><span>Feb</span></div>
                <div class="trend-bar" style="height: 45%"><span>Mar</span></div>
                <div class="trend-bar" style="height: 90%"><span>Apr</span></div>
                <div class="trend-bar" style="height: 80%"><span>May</span></div>
                <div class="trend-bar" style="height: 95%"><span>Jun</span></div>
              </div>
            </div>
          </div>
        </div>

        <div class="achievements">
          <h3>Achievements</h3>
          <div id="achievementsList" class="achievements-list">
            <!-- Achievements will be populated here -->
          </div>
        </div>
      </div>
    `

    this.updateReportsData()
    this.updateAchievements()
  }

  updateReportsData() {
    const periodSelect = document.getElementById("reportPeriod")
    const period = periodSelect ? periodSelect.value : "month"
    const data = this.calculateReportData(period)

    this.setElementText("reportTotalWaste", `${data.totalWaste} kg`)
    this.setElementText("reportTotalRecycled", `${data.totalRecycled} kg`)
    this.setElementText("reportRecyclingRate", `${data.recyclingRate}%`)
    this.setElementText("reportCarbonSaved", `${data.carbonSaved} kg`)
    this.setElementText("treesEquivalent", Math.floor(data.carbonSaved / 22))
    this.setElementText("waterSaved", `${Math.floor(data.totalRecycled * 15)} L`)
    this.setElementText("energySaved", `${Math.floor(data.totalRecycled * 3.5)} kWh`)
  }

  calculateReportData(period) {
    const now = new Date()
    let startDate

    switch (period) {
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case "quarter":
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        break
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1)
        break
      default:
        startDate = new Date(0) // All time
    }

    const periodCollections = this.collections.filter(
      (c) => c.citizenId === this.currentCitizen.id && new Date(c.createdAt) >= startDate && c.status === "completed",
    )

    const periodRecycling = this.recyclingData.filter(
      (r) => r.citizenId === this.currentCitizen.id && new Date(r.timestamp) >= startDate,
    )

    const totalWaste = periodCollections.reduce((sum, c) => sum + (c.actualWeight || c.estimatedWeight), 0)
    const totalRecycled = periodRecycling.reduce((sum, r) => sum + r.weight, 0)
    const recyclingRate = totalWaste > 0 ? Math.round((totalRecycled / totalWaste) * 100) : 0
    const carbonSaved = Math.round(totalRecycled * 2.3)

    return {
      totalWaste: totalWaste.toFixed(1),
      totalRecycled: totalRecycled.toFixed(1),
      recyclingRate,
      carbonSaved,
    }
  }

  updateAchievements() {
    const achievements = this.getAchievements()
    const achievementsList = document.getElementById("achievementsList")
    if (!achievementsList) return

    achievementsList.innerHTML = achievements
      .map(
        (achievement) => `
      <div class="achievement-item ${achievement.earned ? "earned" : "locked"}">
        <div class="achievement-icon">
          <i class="fas fa-${achievement.icon}"></i>
        </div>
        <div class="achievement-info">
          <h4>${achievement.name}</h4>
          <p>${achievement.description}</p>
          ${
            achievement.earned
              ? `<small>Earned on ${this.formatDate(achievement.earnedDate)}</small>`
              : `<small>Progress: ${achievement.progress}/${achievement.target}</small>`
          }
        </div>
      </div>
    `,
      )
      .join("")
  }

  getAchievements() {
    const totalRecycled = this.currentCitizen.totalWasteRecycled || 0
    const collectionsCount = this.collections.filter(
      (c) => c.citizenId === this.currentCitizen.id && c.status === "completed",
    ).length
    const ecoPoints = this.currentCitizen.ecoPoints || 0

    return [
      {
        id: "first_recycle",
        name: "First Steps",
        description: "Log your first recycling activity",
        icon: "seedling",
        target: 1,
        progress: Math.min(totalRecycled > 0 ? 1 : 0, 1),
        earned: totalRecycled > 0,
        earnedDate: this.recyclingData.find((r) => r.citizenId === this.currentCitizen.id)?.timestamp,
      },
      {
        id: "eco_warrior",
        name: "Eco Warrior",
        description: "Recycle 50kg of materials",
        icon: "shield-alt",
        target: 50,
        progress: Math.min(totalRecycled, 50),
        earned: totalRecycled >= 50,
        earnedDate: null,
      },
      {
        id: "collection_master",
        name: "Collection Master",
        description: "Complete 10 waste collections",
        icon: "truck",
        target: 10,
        progress: Math.min(collectionsCount, 10),
        earned: collectionsCount >= 10,
        earnedDate: null,
      },
      {
        id: "point_collector",
        name: "Point Collector",
        description: "Earn 1000 EcoPoints",
        icon: "coins",
        target: 1000,
        progress: Math.min(ecoPoints, 1000),
        earned: ecoPoints >= 1000,
        earnedDate: null,
      },
    ]
  }

  downloadReport() {
    this.showNotification("Report download feature coming soon!", "info")
  }

  // Education Tab
  loadEducationTab() {
    const educationTab = document.getElementById("education")
    if (!educationTab) return

    educationTab.innerHTML = `
      <div class="tab-header">
        <h2>Eco Education Center</h2>
        <p>Learn about sustainable waste management and environmental protection</p>
      </div>

      <div class="education-progress">
        <h3>Your Learning Progress</h3>
        <div class="progress-overview">
          <div class="progress-stat">
            <h4 id="coursesCompleted">0</h4>
            <p>Courses Completed</p>
          </div>
          <div class="progress-stat">
            <h4 id="certificatesEarned">0</h4>
            <p>Certificates Earned</p>
          </div>
          <div class="progress-stat">
            <h4 id="learningPoints">0</h4>
            <p>Learning Points</p>
          </div>
        </div>
      </div>

      <div class="education-categories">
        <div class="category-grid">
          <div class="education-category" onclick="app.showEducationContent('waste-basics')">
            <div class="category-icon">
              <i class="fas fa-trash-alt"></i>
            </div>
            <h3>Waste Management Basics</h3>
            <p>Learn the fundamentals of proper waste management</p>
            <div class="category-progress">
              <div class="progress-bar">
                <div class="progress" style="width: 0%"></div>
              </div>
              <span>0/5 lessons</span>
            </div>
          </div>

          <div class="education-category" onclick="app.showEducationContent('recycling-guide')">
            <div class="category-icon">
              <i class="fas fa-recycle"></i>
            </div>
            <h3>Recycling Guide</h3>
            <p>Master the art of recycling different materials</p>
            <div class="category-progress">
              <div class="progress-bar">
                <div class="progress" style="width: 0%"></div>
              </div>
              <span>0/7 lessons</span>
            </div>
          </div>

          <div class="education-category" onclick="app.showEducationContent('composting')">
            <div class="category-icon">
              <i class="fas fa-seedling"></i>
            </div>
            <h3>Home Composting</h3>
            <p>Turn organic waste into valuable compost</p>
            <div class="category-progress">
              <div class="progress-bar">
                <div class="progress" style="width: 0%"></div>
              </div>
              <span>0/4 lessons</span>
            </div>
          </div>

          <div class="education-category" onclick="app.showEducationContent('climate-action')">
            <div class="category-icon">
              <i class="fas fa-globe-africa"></i>
            </div>
            <h3>Climate Action</h3>
            <p>Understand your role in fighting climate change</p>
            <div class="category-progress">
              <div class="progress-bar">
                <div class="progress" style="width: 0%"></div>
              </div>
              <span>0/6 lessons</span>
            </div>
          </div>
        </div>
      </div>

      <div class="recent-learning">
        <h3>Continue Learning</h3>
        <div id="recentLearningList" class="learning-list">
          <p class="no-data">Start your first course to see your progress here</p>
        </div>
      </div>
    `
  }

  showEducationContent(category) {
    this.showNotification(`Opening ${category} course...`, "info")
  }

  // Profile Tab
  loadProfileTab() {
    const profileTab = document.getElementById("profile")
    if (!profileTab) return

    const citizen = this.currentCitizen

    profileTab.innerHTML = `
      <div class="tab-header">
        <h2>My Profile</h2>
        <p>Manage your personal information and preferences</p>
      </div>

      <div class="profile-content">
        <div class="profile-section">
          <h3>Personal Information</h3>
          <form id="profileUpdateForm" class="profile-form">
            <div class="form-row">
              <div class="form-group">
                <label for="profileFirstName">First Name</label>
                <input type="text" id="profileFirstName" value="${citizen.firstName}" required>
              </div>
              <div class="form-group">
                <label for="profileLastName">Last Name</label>
                <input type="text" id="profileLastName" value="${citizen.lastName}" required>
              </div>
            </div>
            <div class="form-group">
              <label for="profileEmail">Email Address</label>
              <input type="email" id="profileEmail" value="${citizen.email}" required>
            </div>
            <div class="form-group">
              <label for="profilePhone">Phone Number</label>
              <input type="tel" id="profilePhone" value="${citizen.phone}" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="profileState">State</label>
                <select id="profileState" required>
                  <option value="${citizen.state}" selected>${citizen.state}</option>
                </select>
              </div>
              <div class="form-group">
                <label for="profileCity">City</label>
                <input type="text" id="profileCity" value="${citizen.city}" required>
              </div>
            </div>
            <div class="form-group">
              <label for="profileAddress">Address</label>
              <textarea id="profileAddress" rows="3" required>${citizen.address}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">Update Profile</button>
          </form>
        </div>

        <div class="profile-stats">
          <h3>Your EcoNaija Journey</h3>
          <div class="journey-stats">
            <div class="journey-stat">
              <i class="fas fa-calendar-alt"></i>
              <div>
                <h4>Member Since</h4>
                <p>${this.formatDate(citizen.joinDate)}</p>
              </div>
            </div>
            <div class="journey-stat">
              <i class="fas fa-fire"></i>
              <div>
                <h4>Current Streak</h4>
                <p>${citizen.recyclingStreak || 0} days</p>
              </div>
            </div>
            <div class="journey-stat">
              <i class="fas fa-trophy"></i>
              <div>
                <h4>Achievements</h4>
                <p>${citizen.achievements?.length || 1} earned</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `

    const form = document.getElementById("profileUpdateForm")
    if (form) {
      form.addEventListener("submit", (e) => this.handleProfileUpdate(e))
    }
  }

  handleProfileUpdate(e) {
    e.preventDefault()

    const updatedData = {
      firstName: this.getInputValue("profileFirstName"),
      lastName: this.getInputValue("profileLastName"),
      email: this.getInputValue("profileEmail").toLowerCase(),
      phone: this.getInputValue("profilePhone"),
      state: this.getInputValue("profileState"),
      city: this.getInputValue("profileCity"),
      address: this.getInputValue("profileAddress"),
    }

    // Update citizen data
    Object.assign(this.currentCitizen, updatedData)
    this.saveDataToStorage()

    // Update header
    this.updateDashboardHeader()

    this.showNotification("Profile updated successfully!", "success")
  }

  // Settings Tab
  loadSettingsTab() {
    const settingsTab = document.getElementById("settings")
    if (!settingsTab) return

    const preferences = this.currentCitizen.preferences || {}

    settingsTab.innerHTML = `
      <div class="tab-header">
        <h2>Settings</h2>
        <p>Customize your EcoNaija experience</p>
      </div>

      <div class="settings-content">
        <div class="settings-section">
          <h3>Notifications</h3>
          <div class="settings-options">
            <label class="setting-option">
              <input type="checkbox" id="emailNotifications" ${preferences.emailUpdates ? "checked" : ""}>
              <span class="checkmark"></span>
              <div class="option-info">
                <h4>Email Notifications</h4>
                <p>Receive updates about collections and rewards via email</p>
              </div>
            </label>
            <label class="setting-option">
              <input type="checkbox" id="collectionReminders" ${preferences.collectionReminders ? "checked" : ""}>
              <span class="checkmark"></span>
              <div class="option-info">
                <h4>Collection Reminders</h4>
                <p>Get reminded about upcoming waste collections</p>
              </div>
            </label>
            <label class="setting-option">
              <input type="checkbox" id="achievementNotifications" ${preferences.achievements ? "checked" : ""}>
              <span class="checkmark"></span>
              <div class="option-info">
                <h4>Achievement Notifications</h4>
                <p>Be notified when you earn new achievements</p>
              </div>
            </label>
          </div>
        </div>

        <div class="settings-section">
          <h3>Privacy</h3>
          <div class="settings-options">
            <label class="setting-option">
              <input type="checkbox" id="shareProgress" ${preferences.shareProgress ? "checked" : ""}>
              <span class="checkmark"></span>
              <div class="option-info">
                <h4>Share Progress</h4>
                <p>Allow your recycling progress to be shared in community leaderboards</p>
              </div>
            </label>
            <label class="setting-option">
              <input type="checkbox" id="dataAnalytics" ${preferences.analytics !== false ? "checked" : ""}>
              <span class="checkmark"></span>
              <div class="option-info">
                <h4>Usage Analytics</h4>
                <p>Help improve EcoNaija by sharing anonymous usage data</p>
              </div>
            </label>
          </div>
        </div>

        <div class="settings-section">
          <h3>Account Actions</h3>
          <div class="account-actions">
            <button class="btn btn-secondary" onclick="app.exportData()">
              <i class="fas fa-download"></i> Export My Data
            </button>
            <button class="btn btn-warning" onclick="app.resetProgress()">
              <i class="fas fa-undo"></i> Reset Progress
            </button>
            <button class="btn btn-danger" onclick="app.deleteAccount()">
              <i class="fas fa-trash"></i> Delete Account
            </button>
          </div>
        </div>

        <div class="settings-actions">
          <button class="btn btn-primary" onclick="app.saveSettings()">Save Settings</button>
        </div>
      </div>
    `
  }

  saveSettings() {
    const preferences = {
      emailUpdates: document.getElementById("emailNotifications")?.checked || false,
      collectionReminders: document.getElementById("collectionReminders")?.checked || false,
      achievements: document.getElementById("achievementNotifications")?.checked || false,
      shareProgress: document.getElementById("shareProgress")?.checked || false,
      analytics: document.getElementById("dataAnalytics")?.checked || false,
    }

    this.currentCitizen.preferences = preferences
    this.saveDataToStorage()

    this.showNotification("Settings saved successfully!", "success")
  }

  exportData() {
    const userData = {
      profile: this.currentCitizen,
      collections: this.collections.filter((c) => c.citizenId === this.currentCitizen.id),
      recycling: this.recyclingData.filter((r) => r.citizenId === this.currentCitizen.id),
      activities: this.activities.filter((a) => a.citizenId === this.currentCitizen.id),
      rewards: this.rewards.filter((r) => r.citizenId === this.currentCitizen.id),
    }

    const dataStr = JSON.stringify(userData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })

    const link = document.createElement("a")
    link.href = URL.createObjectURL(dataBlob)
    link.download = `econaija-data-${this.currentCitizen.firstName}-${new Date().toISOString().split("T")[0]}.json`
    link.click()

    this.showNotification("Data exported successfully!", "success")
  }

  resetProgress() {
    if (confirm("Are you sure you want to reset all your progress? This action cannot be undone.")) {
      // Reset citizen stats
      this.currentCitizen.totalWasteGenerated = 0
      this.currentCitizen.totalWasteRecycled = 0
      this.currentCitizen.carbonSaved = 0
      this.currentCitizen.ecoPoints = 100 // Keep welcome bonus
      this.currentCitizen.level = 1
      this.currentCitizen.recyclingStreak = 0
      this.currentCitizen.achievements = ["welcome"]

      // Remove user data
      this.collections = this.collections.filter((c) => c.citizenId !== this.currentCitizen.id)
      this.recyclingData = this.recyclingData.filter((r) => r.citizenId !== this.currentCitizen.id)
      this.activities = this.activities.filter((a) => a.citizenId !== this.currentCitizen.id)
      this.rewards = this.rewards.filter((r) => r.citizenId !== this.currentCitizen.id)

      this.saveDataToStorage()
      this.updateDashboardHeader()
      this.loadDashboardContent()

      this.showNotification("Progress reset successfully!", "info")
    }
  }

  deleteAccount() {
    if (
      confirm(
        "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.",
      )
    ) {
      if (confirm("This is your final warning. Are you absolutely sure you want to delete your EcoNaija account?")) {
        // Remove all user data
        this.citizens = this.citizens.filter((c) => c.id !== this.currentCitizen.id)
        this.collections = this.collections.filter((c) => c.citizenId !== this.currentCitizen.id)
        this.recyclingData = this.recyclingData.filter((r) => r.citizenId !== this.currentCitizen.id)
        this.activities = this.activities.filter((a) => a.citizenId !== this.currentCitizen.id)
        this.rewards = this.rewards.filter((r) => r.citizenId !== this.currentCitizen.id)

        this.saveDataToStorage()
        this.logoutCitizen()

        this.showNotification("Account deleted successfully. We're sorry to see you go!", "info")
      }
    }
  }

  // Help Tab
  loadHelpTab() {
    const helpTab = document.getElementById("help")
    if (!helpTab) return

    helpTab.innerHTML = `
      <div class="tab-header">
        <h2>Help & Support</h2>
        <p>Get help with using EcoNaija</p>
      </div>

      <div class="help-content">
        <div class="help-search">
          <input type="text" placeholder="Search for help..." class="help-search-input">
          <button class="btn btn-primary">Search</button>
        </div>

        <div class="help-categories">
          <div class="help-category">
            <h3><i class="fas fa-question-circle"></i> Frequently Asked Questions</h3>
            <div class="faq-list">
              <div class="faq-item">
                <h4>How do I schedule a waste collection?</h4>
                <p>Go to the Waste Collection tab, fill out the collection form with your waste details, and select your preferred date and time.</p>
              </div>
              <div class="faq-item">
                <h4>How do EcoPoints work?</h4>
                <p>You earn EcoPoints by recycling materials and completing collections. Use them to redeem rewards in the Rewards tab.</p>
              </div>
              <div class="faq-item">
                <h4>What types of waste can be collected?</h4>
                <p>We collect organic waste, plastic, paper, metal, glass, and electronic waste. Each type has specific handling requirements.</p>
              </div>
            </div>
          </div>

          <div class="help-category">
            <h3><i class="fas fa-phone"></i> Contact Support</h3>
            <div class="contact-options">
              <div class="contact-option">
                <i class="fas fa-envelope"></i>
                <div>
                  <h4>Email Support</h4>
                  <p>support@econaija.ng</p>
                </div>
              </div>
              <div class="contact-option">
                <i class="fas fa-phone"></i>
                <div>
                  <h4>Phone Support</h4>
                  <p>+234 800 ECO NAIJA</p>
                </div>
              </div>
              <div class="contact-option">
                <i class="fas fa-comments"></i>
                <div>
                  <h4>Live Chat</h4>
                  <p>Available 9AM - 6PM WAT</p>
                </div>
              </div>
            </div>
          </div>

          <div class="help-category">
            <h3><i class="fas fa-book"></i> User Guide</h3>
            <div class="guide-links">
              <a href="#" class="guide-link">
                <i class="fas fa-play-circle"></i>
                Getting Started with EcoNaija
              </a>
              <a href="#" class="guide-link">
                <i class="fas fa-play-circle"></i>
                How to Schedule Collections
              </a>
              <a href="#" class="guide-link">
                <i class="fas fa-play-circle"></i>
                Maximizing Your EcoPoints
              </a>
              <a href="#" class="guide-link">
                <i class="fas fa-play-circle"></i>
                Understanding Your Impact Report
              </a>
            </div>
          </div>
        </div>
      </div>
    `
  }

  // Utility Methods
  toggleUserMenu() {
    const dropdown = document.getElementById("userDropdown")
    if (dropdown) {
      dropdown.classList.toggle("show")
    }
  }

  logoutCitizen() {
    this.currentCitizen = null
    localStorage.removeItem("econaija_current_citizen")
    this.showLandingPage()
    this.showNotification("Logged out successfully!", "info")
  }

  addActivity(citizenId, type, title, description) {
    const activity = {
      id: this.generateId(),
      citizenId,
      type,
      title,
      description,
      timestamp: new Date().toISOString(),
    }

    this.activities.unshift(activity)
    this.saveDataToStorage()
  }

  awardPoints(points, reason) {
    this.currentCitizen.ecoPoints += points

    // Check for level up
    const newLevel = Math.floor(this.currentCitizen.ecoPoints / 1000) + 1
    if (newLevel > this.currentCitizen.level) {
      this.currentCitizen.level = newLevel
      this.showNotification(`Congratulations! You've reached Level ${newLevel}!`, "success")

      this.addActivity(this.currentCitizen.id, "level", "Level Up!", `Reached Level ${newLevel}`)
    }

    this.addActivity(this.currentCitizen.id, "points", "EcoPoints Earned", `+${points} points: ${reason}`)

    this.saveDataToStorage()
    this.updateDashboardHeader()
  }

  getActivityIcon(type) {
    const icons = {
      login: "sign-in-alt",
      signup: "user-plus",
      collection: "truck",
      recycling: "recycle",
      points: "coins",
      level: "trophy",
      reward: "gift",
    }
    return icons[type] || "info-circle"
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  formatDateTime(dateString) {
    return new Date(dateString).toLocaleString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  updateLandingStats() {
    // Animate landing page statistics
    this.animateCounter("totalCitizens", this.citizens.length + 12000)
    this.animateCounter("wasteCollected", this.collections.length * 15 + 8500)
    this.animateCounter("recycledMaterial", this.recyclingData.length * 8 + 6200)
    this.animateCounter("citiesServed", 25)
  }

  animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId)
    if (!element) return

    const duration = 2000
    const steps = 60
    const increment = targetValue / steps
    let current = 0

    const timer = setInterval(() => {
      current += increment
      if (current >= targetValue) {
        current = targetValue
        clearInterval(timer)
      }
      element.textContent = Math.floor(current).toLocaleString()
    }, duration / steps)
  }

  showNotification(message, type = "info") {
    const container = document.getElementById("notificationContainer")
    if (!container) return

    const notification = document.createElement("div")
    notification.className = `notification ${type}`

    const icon = {
      success: "check-circle",
      error: "exclamation-circle",
      warning: "exclamation-triangle",
      info: "info-circle",
    }[type]

    notification.innerHTML = `
      <i class="fas fa-${icon}"></i>
      <span>${message}</span>
    `

    container.appendChild(notification)

    // Animate in
    setTimeout(() => notification.classList.add("show"), 100)

    // Remove after 4 seconds
    setTimeout(() => {
      notification.classList.remove("show")
      setTimeout(() => {
        if (container.contains(notification)) {
          container.removeChild(notification)
        }
      }, 300)
    }, 4000)
  }
}

// Initialize the application
const app = new EcoNaijaApp()

// Global functions for HTML onclick handlers
window.showAuthModal = (type) => app.showAuthModal(type)
window.closeAuthModal = () => app.closeAuthModal()
window.switchAuthForm = (type) => app.switchAuthForm(type)
window.showTab = (tab) => app.showTab(tab)
window.toggleUserMenu = () => app.toggleUserMenu()
window.logoutCitizen = () => app.logoutCitizen()

// Close user menu when clicking outside
document.addEventListener("click", (e) => {
  const userMenu = document.querySelector(".user-menu")
  const dropdown = document.getElementById("userDropdown")

  if (userMenu && dropdown && !userMenu.contains(e.target)) {
    dropdown.classList.remove("show")
  }
})
