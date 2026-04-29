window.addEventListener('load', function() {
    const defaultCardsArr = [
        { name: "ball", img: './images/ball.JPG' },
        { name: "banana", img: './images/banana.JPG' },
        { name: "bucket", img: './images/bucket.JPG' },
        { name: "pennyfarthing", img: './images/pennyfarthing.JPG' },
        { name: "rocket", img: './images/rocket.JPG' },
        { name: "soap", img: './images/soap.JPG' },
        { name: "sun", img: './images/sun.JPG' },
        { name: "tomato", img: './images/tomato.JPG' }
    ];

    const successMessages = ["Noice!", "Good on ya!", "Oooh, clever", "Mind like a steel trap!"];
    const failMessages = ["Bugger!", "Nahp", "Sigh ... no", "Are you trying?", "My grandma can do better"];

    const difficultyConfig = {
        easy: {
            gridSize: 4,
            pairs: 8,
            timeLimit: 60,
            turnsLimit: 20
        },
        medium: {
            gridSize: 6,
            pairs: 18,
            timeLimit: 120,
            turnsLimit: 50
        },
        hard: {
            gridSize: 8,
            pairs: 32,
            timeLimit: 180,
            turnsLimit: 80
        }
    };

    const grid = document.getElementById("memory-grid");
    const message = document.getElementById("message");
    const triesDom = document.getElementById("tries");
    const overlay = document.querySelector(".grid-overlay");
    const game = document.querySelector(".grid-wrapper");
    const btn = document.getElementById('resetBtn');
    const backToMenuBtn = document.getElementById('back-to-menu-btn');
    const menuScreen = document.getElementById('menu-screen');
    const gameScreen = document.getElementById('game-screen');
    const difficultyBtns = document.querySelectorAll('.difficulty-btn');
    const startGameBtn = document.getElementById('start-game-btn');
    const remainingCardsDom = document.getElementById('remaining-cards');
    const timerDom = document.getElementById('timer');
    const comboDom = document.getElementById('combo');
    const timeLimitDom = document.getElementById('time-limit');
    const turnsLimitDom = document.getElementById('turns-limit');
    const timedModeItem = document.getElementById('timed-mode-item');
    const turnsModeItem = document.getElementById('turns-mode-item');
    const memoryPreviewCheckbox = document.getElementById('memory-preview');
    const customCardsCheckbox = document.getElementById('custom-cards');
    const customCardsSection = document.getElementById('custom-cards-section');
    const fileInput = document.getElementById('file-input');
    const uploadArea = document.getElementById('upload-area');
    const previewContainer = document.getElementById('preview-container');
    const memoryPreviewOverlay = document.getElementById('memory-preview-overlay');
    const previewCountdownText = document.getElementById('preview-countdown-text');
    const gameOverOverlay = document.getElementById('game-over-overlay');
    const gameOverTitle = document.getElementById('game-over-title');
    const gameOverMessage = document.getElementById('game-over-message');
    const finalTime = document.getElementById('final-time');
    const finalTries = document.getElementById('final-tries');
    const finalCombo = document.getElementById('final-combo');
    const playAgainBtn = document.getElementById('play-again-btn');
    const menuBtn = document.getElementById('menu-btn');
    const fireworksContainer = document.getElementById('fireworks-container');

    let pickedCards = [];
    let pickedCardsId = [];
    let cardsPlayed = [];
    let tries = 0;
    let combo = 0;
    let maxCombo = 0;
    let startTime = 0;
    let timerInterval = null;
    let timeLimitInterval = null;
    let currentDifficulty = 'easy';
    let currentGameMode = 'normal';
    let isMemoryPreviewEnabled = false;
    let customCardImages = [];
    let currentCardsArr = [];
    let timeRemaining = 0;
    let turnsRemaining = 0;
    let gameActive = false;

    function getRandoEl(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function shuffleArr(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    function startTimer() {
        startTime = Date.now();
        timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            timerDom.textContent = formatTime(elapsed);
        }, 1000);
    }

    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function startTimedMode(timeLimit) {
        timeRemaining = timeLimit;
        timeLimitDom.textContent = formatTime(timeRemaining);
        timeLimitInterval = setInterval(() => {
            timeRemaining--;
            timeLimitDom.textContent = formatTime(timeRemaining);
            if (timeRemaining <= 10) {
                timeLimitDom.style.color = '#ff0000';
                timeLimitDom.style.animation = 'pulse 0.5s ease infinite';
            }
            if (timeRemaining <= 0) {
                endGame(false, '时间耗尽！');
            }
        }, 1000);
    }

    function stopTimedMode() {
        if (timeLimitInterval) {
            clearInterval(timeLimitInterval);
            timeLimitInterval = null;
        }
    }

    function updateStats() {
        const config = difficultyConfig[currentDifficulty];
        const remaining = (config.pairs - cardsPlayed.length) * 2;
        remainingCardsDom.textContent = remaining;
        triesDom.textContent = tries;
        comboDom.textContent = combo;
        
        if (currentGameMode === 'limited-turns') {
            turnsRemaining = difficultyConfig[currentDifficulty].turnsLimit - tries;
            turnsLimitDom.textContent = turnsRemaining;
            if (turnsRemaining <= 5) {
                turnsLimitDom.style.color = '#ff0000';
                turnsLimitDom.style.animation = 'pulse 0.5s ease infinite';
            }
        }
    }

    function handleMessages(res) {
        if (res === "success") {
            combo++;
            if (combo > maxCombo) maxCombo = combo;
            
            const config = difficultyConfig[currentDifficulty];
            if (config.pairs === cardsPlayed.length) {
                message.textContent = "恭喜你赢了！";
                showFireworks();
                setTimeout(() => {
                    endGame(true, '你成功完成了游戏！');
                }, 1500);
            } else {
                if (combo > 1) {
                    message.textContent = `${getRandoEl(successMessages)} 连击 x${combo}!`;
                } else {
                    message.textContent = getRandoEl(successMessages);
                }
                setTimeout(() => {
                    message.textContent = "";
                }, 1000);
            }
        } else {
            combo = 0;
            message.textContent = getRandoEl(failMessages);
            setTimeout(() => {
                message.textContent = "";
            }, 1000);
        }
        updateStats();
    }

    function compareCards() {
        const cards = document.querySelectorAll('.card');
        const cardOne = pickedCardsId[0];
        const cardTwo = pickedCardsId[1];
        
        const cardElOne = cards[cardOne];
        const cardElTwo = cards[cardTwo];
        
        const pairIdOne = currentCardsArr[cardOne].pairId;
        const pairIdTwo = currentCardsArr[cardTwo].pairId;
        
        if (pairIdOne === pairIdTwo) {
            cardsPlayed.push(pickedCards);
            
            cardElOne.classList.add('matched');
            cardElTwo.classList.add('matched');
            
            cardElOne.removeEventListener("click", pickCard, false);
            cardElTwo.removeEventListener("click", pickCard, false);

            handleMessages('success');
        } else {
            cardElOne.classList.add('wrong');
            cardElTwo.classList.add('wrong');
            
            setTimeout(() => {
                cardElOne.classList.remove('flipped', 'wrong');
                cardElTwo.classList.remove('flipped', 'wrong');
                handleMessages('fail');
            }, 500);
        }
        
        pickedCards = [];
        pickedCardsId = [];
        tries++;
        
        if (currentGameMode === 'limited-turns') {
            const config = difficultyConfig[currentDifficulty];
            if (tries >= config.turnsLimit && cardsPlayed.length < config.pairs) {
                setTimeout(() => {
                    endGame(false, '步数用尽！');
                }, 600);
                return;
            }
        }
        
        updateStats();
        overlay.classList.add('hidden');
    }

    function pickCard() {
        if (!gameActive) return;
        
        const cardId = this.getAttribute('data-id');
        
        if (this.classList.contains('flipped') || this.classList.contains('matched')) {
            return;
        }
        
        pickedCards.push(currentCardsArr[cardId].pairId);
        pickedCardsId.push(cardId);
        
        this.classList.add('flipped');
        
        if (pickedCards.length === 2) {
            overlay.classList.remove('hidden');
            setTimeout(() => {
                compareCards();
            }, 800);
        }
    }

    function createCardElement(cardData, index) {
        const card = document.createElement('div');
        card.className = 'card';
        card.setAttribute('data-id', index);
        
        const cardInner = document.createElement('div');
        cardInner.className = 'card-inner';
        
        const cardFront = document.createElement('div');
        cardFront.className = 'card-front';
        cardFront.textContent = '?';
        
        const cardBack = document.createElement('div');
        cardBack.className = 'card-back';
        
        const img = document.createElement('img');
        img.setAttribute('src', cardData.img);
        img.setAttribute('alt', cardData.name);
        
        cardBack.appendChild(img);
        cardInner.appendChild(cardFront);
        cardInner.appendChild(cardBack);
        card.appendChild(cardInner);
        
        card.addEventListener('click', pickCard);
        
        return card;
    }

    function prepareCardArray() {
        const config = difficultyConfig[currentDifficulty];
        let baseCards = [];
        
        if (customCardImages.length > 0 && customCardsCheckbox.checked) {
            const customCount = customCardImages.length;
            
            if (customCount >= config.pairs) {
                baseCards = customCardImages.slice(0, config.pairs);
            } else {
                baseCards = [...customCardImages];
                const remaining = config.pairs - customCount;
                
                const availableDefaults = defaultCardsArr.slice();
                shuffleArr(availableDefaults);
                
                for (let i = 0; i < remaining && availableDefaults.length > 0; i++) {
                    const defaultIndex = i % availableDefaults.length;
                    baseCards.push({
                        ...availableDefaults[defaultIndex],
                        name: `supplement-${availableDefaults[defaultIndex].name}-${i}`
                    });
                }
                
                if (baseCards.length < config.pairs) {
                    const stillNeeded = config.pairs - baseCards.length;
                    const allAvailable = [...customCardImages, ...defaultCardsArr];
                    
                    for (let i = 0; i < stillNeeded; i++) {
                        const sourceIndex = i % allAvailable.length;
                        const loopRound = Math.floor(i / allAvailable.length);
                        baseCards.push({
                            ...allAvailable[sourceIndex],
                            name: `loop-${loopRound}-${allAvailable[sourceIndex].name}`
                        });
                    }
                }
            }
        } else {
            if (defaultCardsArr.length >= config.pairs) {
                baseCards = defaultCardsArr.slice(0, config.pairs);
            } else {
                baseCards = [...defaultCardsArr];
                const remaining = config.pairs - defaultCardsArr.length;
                
                for (let i = 0; i < remaining; i++) {
                    const sourceIndex = i % defaultCardsArr.length;
                    const loopRound = Math.floor(i / defaultCardsArr.length);
                    baseCards.push({
                        ...defaultCardsArr[sourceIndex],
                        name: `loop-${loopRound}-${defaultCardsArr[sourceIndex].name}`
                    });
                }
            }
        }
        
        const cardPairs = [];
        baseCards.forEach((card, index) => {
            cardPairs.push({ ...card, pairId: index });
            cardPairs.push({ ...card, pairId: index });
        });
        
        shuffleArr(cardPairs);
        return cardPairs;
    }

    function createGame() {
        grid.innerHTML = '';
        currentCardsArr = prepareCardArray();
        
        currentCardsArr.forEach((cardData, index) => {
            const cardElement = createCardElement(cardData, index);
            grid.appendChild(cardElement);
        });
        
        updateStats();
    }

    function showMemoryPreview(callback) {
        if (!isMemoryPreviewEnabled) {
            callback();
            return;
        }
        
        const cards = document.querySelectorAll('.card');
        cards.forEach(card => card.classList.add('flipped'));
        
        memoryPreviewOverlay.classList.remove('hidden');
        let countdown = 3;
        previewCountdownText.textContent = countdown;
        
        const countdownInterval = setInterval(() => {
            countdown--;
            previewCountdownText.textContent = countdown;
            
            if (countdown <= 0) {
                clearInterval(countdownInterval);
                memoryPreviewOverlay.classList.add('hidden');
                cards.forEach(card => card.classList.remove('flipped'));
                callback();
            }
        }, 1000);
    }

    function startGame() {
        gameActive = false;
        menuScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        
        tries = 0;
        combo = 0;
        maxCombo = 0;
        pickedCards = [];
        pickedCardsId = [];
        cardsPlayed = [];
        
        timedModeItem.classList.remove('active');
        turnsModeItem.classList.remove('active');
        
        stopTimer();
        stopTimedMode();
        
        timerDom.textContent = '00:00';
        
        timeLimitDom.style.color = '#f5576c';
        timeLimitDom.style.animation = '';
        turnsLimitDom.style.color = '#f5576c';
        turnsLimitDom.style.animation = '';
        
        const config = difficultyConfig[currentDifficulty];
        
        if (currentGameMode === 'timed') {
            timedModeItem.classList.add('active');
        } else if (currentGameMode === 'limited-turns') {
            turnsModeItem.classList.add('active');
            turnsLimitDom.textContent = config.turnsLimit;
        }
        
        createGame();
        
        showMemoryPreview(() => {
            gameActive = true;
            startTimer();
            
            if (currentGameMode === 'timed') {
                startTimedMode(config.timeLimit);
            }
        });
    }

    function endGame(isWin, messageText) {
        gameActive = false;
        stopTimer();
        stopTimedMode();
        
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        
        gameOverTitle.textContent = isWin ? '恭喜获胜！' : '游戏结束';
        gameOverMessage.textContent = messageText;
        finalTime.textContent = formatTime(elapsed);
        finalTries.textContent = tries;
        finalCombo.textContent = maxCombo;
        
        btn.style.display = 'block';
        backToMenuBtn.style.display = 'block';
        
        setTimeout(() => {
            gameOverOverlay.classList.remove('hidden');
        }, 500);
    }

    function resetGame() {
        btn.style.display = 'none';
        backToMenuBtn.style.display = 'none';
        gameOverOverlay.classList.add('hidden');
        hideFireworks();
        
        gameActive = false;
        tries = 0;
        combo = 0;
        maxCombo = 0;
        pickedCards = [];
        pickedCardsId = [];
        cardsPlayed = [];
        message.textContent = '';
        
        stopTimer();
        stopTimedMode();
        
        timerDom.textContent = '00:00';
        timeLimitDom.style.color = '#f5576c';
        timeLimitDom.style.animation = '';
        turnsLimitDom.style.color = '#f5576c';
        turnsLimitDom.style.animation = '';
        
        while (grid.firstChild) {
            grid.removeChild(grid.firstChild);
        }
        
        setTimeout(() => {
            const config = difficultyConfig[currentDifficulty];
            
            if (currentGameMode === 'limited-turns') {
                turnsLimitDom.textContent = config.turnsLimit;
            }
            
            createGame();
            
            showMemoryPreview(() => {
                gameActive = true;
                startTimer();
                
                if (currentGameMode === 'timed') {
                    startTimedMode(config.timeLimit);
                }
            });
        }, 500);
    }

    function showFireworks() {
        fireworksContainer.classList.remove('hidden');
        
        const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#ff69b4'];
        
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                createFireworkBurst(colors);
            }, i * 300);
        }
        
        for (let i = 0; i < 10; i++) {
            setTimeout(() => {
                createFireworkBurst(colors);
            }, 1500 + i * 500);
        }
    }

    function createFireworkBurst(colors) {
        const x = Math.random() * window.innerWidth;
        const y = Math.random() * (window.innerHeight * 0.6);
        
        const particleCount = 20 + Math.floor(Math.random() * 20);
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'firework';
            
            const color = colors[Math.floor(Math.random() * colors.length)];
            particle.style.backgroundColor = color;
            particle.style.boxShadow = `0 0 6px ${color}, 0 0 12px ${color}`;
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            
            const angle = (Math.PI * 2 / particleCount) * i;
            const velocity = 50 + Math.random() * 100;
            const dx = Math.cos(angle) * velocity;
            const dy = Math.sin(angle) * velocity;
            
            particle.style.setProperty('--dx', dx + 'px');
            particle.style.setProperty('--dy', dy + 'px');
            
            const style = document.createElement('style');
            style.textContent = `
                @keyframes firework-fly {
                    0% {
                        opacity: 1;
                        transform: translate(0, 0) scale(1);
                    }
                    100% {
                        opacity: 0;
                        transform: translate(${dx}px, ${dy}px) scale(0);
                    }
                }
            `;
            particle.appendChild(style);
            
            fireworksContainer.appendChild(particle);
            
            setTimeout(() => {
                particle.remove();
            }, 1000);
        }
    }

    function hideFireworks() {
        fireworksContainer.classList.add('hidden');
        fireworksContainer.innerHTML = '';
    }

    function handleFileUpload(files) {
        const fileArray = Array.from(files);
        const imageFiles = fileArray.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            alert('请选择图片文件！');
            return;
        }
        
        const startIndex = customCardImages.length;
        let loadedCount = 0;
        
        imageFiles.forEach((file, index) => {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                const imgSrc = e.target.result;
                
                customCardImages.push({
                    name: `custom-${startIndex + index}`,
                    img: imgSrc
                });
                
                const previewImg = document.createElement('img');
                previewImg.className = 'preview-image';
                previewImg.src = imgSrc;
                previewContainer.appendChild(previewImg);
                
                loadedCount++;
                
                if (loadedCount === imageFiles.length) {
                    if (customCardImages.length % 2 !== 0) {
                        alert('提示：当前图片总数为奇数，游戏时会自动循环复用图片。');
                    }
                }
            };
            
            reader.readAsDataURL(file);
        });
    }

    difficultyBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            difficultyBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentDifficulty = this.dataset.difficulty;
        });
    });

    if (difficultyBtns.length > 0) {
        difficultyBtns[0].classList.add('active');
    }

    document.querySelectorAll('input[name="game-mode"]').forEach(radio => {
        radio.addEventListener('change', function() {
            currentGameMode = this.value;
        });
    });

    customCardsCheckbox.addEventListener('change', function() {
        if (this.checked) {
            customCardsSection.classList.remove('hidden');
        } else {
            customCardsSection.classList.add('hidden');
        }
    });

    memoryPreviewCheckbox.addEventListener('change', function() {
        isMemoryPreviewEnabled = this.checked;
    });

    fileInput.addEventListener('change', function(e) {
        handleFileUpload(e.target.files);
    });

    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        this.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('dragover');
        handleFileUpload(e.dataTransfer.files);
    });

    startGameBtn.addEventListener('click', function() {
        if (customCardsCheckbox.checked) {
            if (customCardImages.length === 0) {
                alert('请至少上传1张图片以开始游戏！');
                return;
            }
            
            const config = difficultyConfig[currentDifficulty];
            const customCount = customCardImages.length;
            const defaultCount = defaultCardsArr.length;
            
            if (customCount < config.pairs) {
                const totalAvailable = customCount + defaultCount;
                
                if (totalAvailable >= config.pairs) {
                    const supplementCount = config.pairs - customCount;
                    alert(`当前已上传 ${customCount} 张自定义图片，选择的难度需要 ${config.pairs} 对卡片。\n\n系统将从默认图片库中抽取 ${supplementCount} 张图片来补充。`);
                } else {
                    const loopRounds = Math.ceil(config.pairs / totalAvailable);
                    alert(`当前已上传 ${customCount} 张自定义图片，加上默认图片库的 ${defaultCount} 张，共 ${totalAvailable} 张可用图片。\n\n选择的难度需要 ${config.pairs} 对卡片，系统将循环使用所有可用图片（共循环 ${loopRounds} 轮）。`);
                }
            }
        }
        
        startGame();
    });

    btn.addEventListener("click", resetGame);
    backToMenuBtn.addEventListener("click", function() {
        gameActive = false;
        stopTimer();
        stopTimedMode();
        hideFireworks();
        gameOverOverlay.classList.add('hidden');
        gameScreen.classList.add('hidden');
        menuScreen.classList.remove('hidden');
    });

    playAgainBtn.addEventListener("click", resetGame);
    menuBtn.addEventListener("click", function() {
        gameActive = false;
        stopTimer();
        stopTimedMode();
        hideFireworks();
        gameOverOverlay.classList.add('hidden');
        gameScreen.classList.add('hidden');
        menuScreen.classList.remove('hidden');
    });
});