/* ============================================
   CONFIGURATION & STATE
   ============================================ */
const MAX_LILIES = 30;
let liliesCount = 0;
let isComplete = false;
let introFaded = false;
const flowers = [];

/* ============================================
   INITIALIZATION
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
    initializeBackground();
    setupIntroScreen();
});

function initializeBackground() {
    // Create initial stars in background (40-60 stars)
    const starsContainer = document.getElementById('starsContainer');
    createAmbientStars(starsContainer, 50);
    
    // Ambient particles that drift constantly
    setInterval(() => {
        if (Math.random() > 0.7) {
            createAmbientParticle();
        }
    }, 800);
}

function createAmbientStars(container, count) {
    // Create visible twinkling stars as small circles
    for (let i = 0; i < count; i++) {
        const star = document.createElement('div');
        star.className = 'star twinkle';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        const duration = 2 + Math.random() * 3; // 2-5s
        const delay = Math.random() * 5; // random start delay
        star.style.setProperty('--twinkle-duration', duration + 's');
        star.style.setProperty('--twinkle-delay', delay + 's');
        container.appendChild(star);
    }
}

function createAmbientParticle() {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    particle.style.left = x + 'px';
    particle.style.top = y + 'px';
    
    const dot = document.createElement('div');
    dot.className = 'particle-dot';
    particle.appendChild(dot);
    
    document.getElementById('particlesContainer').appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, 1500);
}

/* ============================================
   INTRO SCREEN LOGIC
   ============================================ */
function setupIntroScreen() {
    const introScreen = document.getElementById('introScreen');
    
    // Fade in effect is already in CSS, just show it
    introScreen.style.opacity = '1';
    
    // Click anywhere to proceed - use a single handler to avoid double triggers
    const handleIntroClick = (e) => {
        if (introFaded || isComplete) return;
        e.stopPropagation();
        document.removeEventListener('click', handleIntroClick);
        fadeOutIntro();
    };
    document.addEventListener('click', handleIntroClick);
}

function fadeOutIntro() {
    const introScreen = document.getElementById('introScreen');
    introScreen.classList.add('fade-out');
    
    setTimeout(() => {
        introScreen.style.pointerEvents = 'none';
        introScreen.style.zIndex = '-1';
        introFaded = true;
        // Now enable garden clicks
        setupGardenClicks();
    }, 1500);
}

/* Flag to prevent accidental click-plant during intro fade */
let gardenClicksEnabled = false;

/* ============================================
   GARDEN CLICK HANDLER
   ============================================ */
function setupGardenClicks() {
    if (gardenClicksEnabled) return; // Only set up once
    gardenClicksEnabled = true;
    
    const garden = document.getElementById('gardenContainer');
    garden.addEventListener('click', (e) => {
        if (isComplete || !gardenClicksEnabled) return;
        e.stopPropagation();
        
        const rect = garden.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        growFlower(x, y);
    });
}

/* ============================================
   MAIN FLOWER CREATION LOGIC
   ============================================ */
function growFlower(clickX, clickY) {
    if (isComplete) return;
    
    liliesCount++;
    
    // Show counter after first flower
    if (liliesCount === 1) {
        const counter = document.getElementById('counter');
        counter.classList.add('show');
    }
    
    // Update counter
    updateCounter();
    
    // Determine flower parameters with random variations
    const stemHeight = 80 + Math.random() * 70; // 80-150px
    const stemTilt = -8 + Math.random() * 16; // -8 to +8 degrees
    const leafCount = 4 + Math.floor(Math.random() * 3); // 4-6 leaves
    const bloomSize = 0.8 + Math.random() * 0.4; // 0.8-1.2 scale
    
    // Clamp position to keep flower on screen
    const clampedX = Math.max(80, Math.min(clickX, window.innerWidth - 80));
    const clampedY = Math.max(100, Math.min(clickY, window.innerHeight - 100));
    
    // Create flower group
    const flowerGroup = createFlowerGroup(clampedX, clampedY, stemHeight, stemTilt, leafCount, bloomSize);
    
    // Store flower data
    flowers.push({
        x: clampedX,
        y: clampedY,
        group: flowerGroup
    });
    
    // Play stem growth animation
    const stemElement = flowerGroup.querySelector('.flower-stem');
    const stemDuration = 1.8 + Math.random() * 0.4; // 1.8-2.2s for slow graceful growth
    // Set animation-duration directly to ensure it takes effect
    stemElement.style.animationDuration = stemDuration + 's';
    stemElement.classList.add('grow');
    
    // Stagger leaf sprouts evenly across full stem duration
    const leafElements = flowerGroup.querySelectorAll('.flower-leaf');
    leafElements.forEach((leaf, idx) => {
        const delay = (idx / (leafCount + 1)) * stemDuration * 0.95; // Spread across 95% of stem growth
        setTimeout(() => {
            leaf.classList.add('sprout');
        }, delay * 1000);
    });
    
    // Bloom after stem finishes (petals open over 1.2s)
    setTimeout(() => {
        const petalElements = flowerGroup.querySelectorAll('.flower-petal');
        const centerDots = flowerGroup.querySelectorAll('.flower-center-dot');
        
        petalElements.forEach(petal => {
            petal.style.animationDuration = '1.2s';
            petal.classList.add('bloom');
        });
        
        centerDots.forEach(dot => {
            dot.style.animationDuration = '1.2s';
            dot.classList.add('bloom');
        });
        
        // Sparkle burst
        setTimeout(() => {
            createSparkles(clampedX, clampedY);
        }, 100);
    }, stemDuration * 1000);
    
    // Add sway animation after bloom
    setTimeout(() => {
        flowerGroup.classList.add('sway');
        // Set transform-origin at base of stem in SVG coordinate system (100px, 150px based on viewBox)
        flowerGroup.style.setProperty('--sway-origin', '100px 150px');
    }, (stemDuration + 1.0) * 1000);
    
    // Check if complete
    if (liliesCount >= MAX_LILIES) {
        completeGarden();
    }
}

/* ============================================
   FLOWER SVG CREATION
   ============================================ */
function createFlowerGroup(x, y, stemHeight, stemTilt, leafCount, bloomSize) {
    const svg = document.getElementById('gardenSvg');
    
    // Create a wrapper div for positioning (not SVG group)
    // This ensures the flower appears at the exact click position
    const wrapper = document.createElement('div');
    wrapper.style.position = 'absolute';
    wrapper.style.left = x + 'px';
    wrapper.style.top = y + 'px';
    wrapper.style.pointerEvents = 'none';
    
    // Create SVG element for this flower
    const flowerSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    flowerSvg.setAttribute('width', '200');
    flowerSvg.setAttribute('height', '200');
    flowerSvg.setAttribute('viewBox', '-100 -150 200 200');
    flowerSvg.setAttribute('style', 'overflow: visible; position: absolute; left: -100px; top: -150px;');
    
    // Create a group for this flower (within the flower's SVG)
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('class', 'flower-group');
    group.setAttribute('transform', `translate(0, 0)`);
    
    // Draw stem (curved path)
    const stemCurve = createStemPath(stemHeight, stemTilt);
    const stem = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    stem.setAttribute('d', stemCurve);
    stem.setAttribute('class', 'flower-stem grow');
    group.appendChild(stem);
    
    // Add leaves
    for (let i = 0; i < leafCount; i++) {
        const leaf = createLeafElement(stemHeight, i, leafCount);
        leaf.setAttribute('class', 'flower-leaf');
        group.appendChild(leaf);
    }
    
    // Create bloom (6 petals with exact lens shape)
    const bloomGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    bloomGroup.setAttribute('class', 'bloom');
    bloomGroup.setAttribute('transform', `translate(0, ${-stemHeight}) scale(${bloomSize})`);
    bloomGroup.setAttribute('filter', 'drop-shadow(0 0 8px var(--petal-glow)) drop-shadow(0 0 16px var(--petal-glow))');
    
    // 6 petals: exact lens-shaped path rotated 60 degrees each
    const petalPath = 'M 0 0 C -14 -20 -12 -48 0 -62 C 12 -48 14 -20 0 0 Z';
    const petalRotations = [0, 60, 120, 180, 240, 300];
    
    petalRotations.forEach(rotation => {
        const petalGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        petalGroup.setAttribute('transform', `rotate(${rotation})`);
        
        const petal = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        petal.setAttribute('d', petalPath);
        petal.setAttribute('fill', 'var(--petal-color)');
        petal.setAttribute('class', 'flower-petal');
        
        petalGroup.appendChild(petal);
        bloomGroup.appendChild(petalGroup);
    });
    
    // Center stamen dots - exactly 6, one at the base of each petal, evenly spaced
    const dotRotations = [0, 60, 120, 180, 240, 300];
    dotRotations.forEach(rotation => {
        const dotGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        dotGroup.setAttribute('transform', `rotate(${rotation})`);
        
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', '0');
        dot.setAttribute('cy', '-13');
        dot.setAttribute('r', '3');
        dot.setAttribute('fill', 'var(--center-color)');
        dot.setAttribute('class', 'flower-center-dot');
        
        dotGroup.appendChild(dot);
        bloomGroup.appendChild(dotGroup);
    });
    
    group.appendChild(bloomGroup);
    flowerSvg.appendChild(group);
    wrapper.appendChild(flowerSvg);
    
    // Append wrapper to garden container (not SVG)
    document.getElementById('gardenContainer').appendChild(wrapper);
    
    return group;
}

function createStemPath(height, tilt) {
    // Create a curved stem path
    const tiltRad = (tilt * Math.PI) / 180;
    const controlX = Math.sin(tiltRad) * height * 0.3;
    const endX = Math.sin(tiltRad) * height * 0.1;
    
    // Quadratic bezier curve
    return `M 0 0 Q ${controlX} ${height * 0.5} ${endX} ${-height}`;
}

function createLeafElement(stemHeight, index, leafCount) {
    const leaf = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    // Position along stem at different heights (25%, 40%, 55%, 70%, 85%)
    const positions = [0.25, 0.40, 0.55, 0.70, 0.85];
    const positionIndex = index % positions.length;
    const t = positions[positionIndex];
    const posY = -stemHeight * t;
    
    // Alternate left/right with random variation
    const side = index % 2 === 0 ? 1 : -1;
    const baseAngle = 40 * side; // -40 or 40
    const variation = (Math.random() - 0.5) * 20; // +/- 10
    const angle = baseAngle + variation;
    
    // Create leaf using the exact small petal shape
    const leafPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    leafPath.setAttribute('d', 'M 0 0 C -6 -10 -5 -22 0 -30 C 5 -22 6 -10 0 0 Z');
    leafPath.setAttribute('fill', 'var(--leaf-color)');
    leafPath.setAttribute('filter', 'drop-shadow(0 0 6px rgba(111, 220, 111, 0.3))');
    
    leaf.setAttribute('transform', `translate(0, ${posY}) rotate(${angle})`);
    leaf.appendChild(leafPath);
    
    return leaf;
}

function createPetalElement(angle) {
    // This function is no longer used - petals are now created directly in createFlowerGroup
    // Kept for reference, but bloom petals use the exact lens-shaped path instead
    return null;
}

/* ============================================
   SPARKLE PARTICLES ON BLOOM
   ============================================ */
function createSparkles(x, y) {
    const container = document.getElementById('particlesContainer');
    const sparkleCount = 12 + Math.floor(Math.random() * 8);
    
    for (let i = 0; i < sparkleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle burst';
        
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        
        const dot = document.createElement('div');
        dot.className = 'particle-dot';
        particle.appendChild(dot);
        
        // Random burst direction
        const angle = (Math.random() * Math.PI * 2);
        const distance = 50 + Math.random() * 80;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        
        particle.style.setProperty('--tx', tx + 'px');
        particle.style.setProperty('--ty', ty + 'px');
        
        container.appendChild(particle);
        
        setTimeout(() => {
            particle.remove();
        }, 1000);
    }
}

/* ============================================
   COUNTER UPDATE
   ============================================ */
function updateCounter() {
    const counterText = document.getElementById('counterText');
    counterText.textContent = `${liliesCount} / ${MAX_LILIES}`;
}

/* ============================================
   COMPLETION & ENDING
   ============================================ */
function completeGarden() {
    isComplete = true;
    
    const garden = document.getElementById('gardenContainer');
    garden.classList.add('complete');
    garden.style.pointerEvents = 'none';
    
    // Show ending overlay after a pause
    setTimeout(() => {
        showEndingOverlay();
    }, 1500);
}

function showEndingOverlay() {
    const overlay = document.getElementById('endingOverlay');
    overlay.classList.add('show');
    
    // Setup button
    const button = document.getElementById('endingButton');
    button.addEventListener('click', showLetterCard);
}

/* ============================================
   LETTER CARD
   ============================================ */
function showLetterCard() {
    const overlay = document.getElementById('letterOverlay');
    overlay.classList.add('show');
    
    setupLetterCardClose();
}

function setupLetterCardClose() {
    const overlay = document.getElementById('letterOverlay');
    const closeBtn = document.getElementById('letterClose');
    
    closeBtn.addEventListener('click', () => {
        closeLetterCard();
    });
    
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            closeLetterCard();
        }
    });
}

function closeLetterCard() {
    const overlay = document.getElementById('letterOverlay');
    overlay.classList.remove('show');
}

/* ============================================
   WINDOW RESIZE (responsive handling)
   ============================================ */
window.addEventListener('resize', () => {
    // Keep SVG dimensions correct
    const svg = document.getElementById('gardenSvg');
    svg.setAttribute('width', window.innerWidth);
    svg.setAttribute('height', window.innerHeight);
});

// Set initial SVG dimensions
window.dispatchEvent(new Event('resize'));
