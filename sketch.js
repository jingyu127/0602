let monsters = [];
let bullets = [];
let particles = []; 
let colors = ['#eae4e9', '#fff1e6', '#fde2e4', '#fad2e1', '#e2ece9', '#bee1e6', '#f0efeb', '#dfe7fd', '#cddafd'];
const NUM_INITIAL_MONSTERS = 20;

// 遊戲狀態控制
let gameState = "START";

// 遊戲數據
let score = 0;
let gameTimer = 30; 
let gameStartTime = 0;
let lastSpawnTime = 0;
let spawnInterval = 3000; 

let btnX, btnY, btnW, btnH;

function setup() {
  createCanvas(windowWidth, windowHeight);
  btnW = 200;
  btnH = 50;
}

function draw() {
  background(0); 

  // 動態更新置中按鈕的 Y 軸位置
  btnX = width / 2 - btnW / 2;
  btnY = height / 2 + 100; 

  // 分流狀態
  if (gameState === "START") {
    drawStartScreen();
  } else if (gameState === "PLAY") {
    drawPlayScreen();
  } else if (gameState === "END") {
    drawEndScreen();
  }
}

// === 1. 封面畫面 ===
function drawStartScreen() {
  textAlign(CENTER, CENTER);
  noStroke();
  
  fill('#fad2e1');
  textSize(50);
  text("圓角星星射擊戰！", width / 2, height / 2 - 140);

  fill(255);
  textSize(20);
  let rules = "【遊戲規則】\n\n1. 移動滑鼠控制畫面中央的箭頭方向\n2. 點擊滑鼠左鍵發射強力子彈\n3. 射死一隻可愛的星星怪物得 1 分\n4. 限時 30 秒，看你能拿幾分！";
  text(rules, width / 2, height / 2 - 10);

  push();
  if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
    fill('#bee1e6');
    cursor(HAND);
  } else {
    fill(255);
    cursor(ARROW);
  }
  rect(btnX, btnY, btnW, btnH, 10); 
  
  fill(0);
  textSize(22);
  text("開始遊戲", width / 2, btnY + btnH / 2);
  pop();
}

// === 2. 遊戲進行畫面 ===
function drawPlayScreen() {
  cursor(ARROW); 

  let centerX = width / 2;
  let centerY = height / 2;

  // 計算倒數計時
  let elapsed = floor((millis() - gameStartTime) / 1000);
  gameTimer = 30 - elapsed; 

  // ⏱️ 修正點：時間到就直接換狀態，不要 return 一片黑
  if (gameTimer <= 0) {
    gameTimer = 0;
    gameState = "END";
    return;
  }

  if (millis() - lastSpawnTime > spawnInterval) {
    spawnCornerMonster();
    lastSpawnTime = millis();
  }

  // 更新小怪物的驚嚇狀態
  for (let m of monsters) {
    m.isShocked = false;
    let distToMouse = dist(m.x, m.y, mouseX, mouseY);
    if (distToMouse < 150) {
      m.isShocked = true;
    }
  }

  // 更新與顯示子彈
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].update();
    bullets[i].display();

    for (let j = monsters.length - 1; j >= 0; j--) {
      bullets[i].scare(monsters[j]);

      if (bullets[i].hits(monsters[j])) {
        createExplosion(monsters[j].x, monsters[j].y, monsters[j].color);
        monsters.splice(j, 1); 
        bullets.splice(i, 1);  
        score++; 
        break; 
      }
    }

    if (bullets[i] && bullets[i].isOffscreen()) {
      bullets.splice(i, 1);
    }
  }

  // 更新與顯示所有星星小怪物
  for (let m of monsters) {
    m.update();
    m.display();
  }

  // 更新與顯示爆破粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].display();
    if (particles[i].isDead()) {
      particles.splice(i, 1); 
    }
  }

  // 繪製控制箭頭
  let arrowAngle = atan2(mouseY - centerY, mouseX - centerX);
  push();
  translate(centerX, centerY);
  rotate(arrowAngle);
  stroke(255);
  strokeWeight(3);
  fill(150);
  beginShape();
  vertex(30, 0);    
  vertex(10, -15);  
  vertex(15, -5);   
  vertex(-15, -5);  
  vertex(-15, 5);   
  vertex(15, 5);    
  vertex(10, 15);   
  endShape(CLOSE);
  pop();

  drawUI();
}

// === 3. 結算封底畫面 (修復原本不會顯示的問題) ===
function drawEndScreen() {
  textAlign(CENTER, CENTER);
  noStroke();

  // 結束標題
  fill('#ff0055');
  textSize(60);
  text("TIME UP!", width / 2, height / 2 - 80);

  // 最終分數
  fill(255);
  textSize(30);
  text("最終得分：" + score + " 分", width / 2, height / 2 + 10);

  // 重新渲染手動繪製的「再玩一次」按鈕
  push();
  if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
    fill('#fad2e1');
    cursor(HAND);
  } else {
    fill(255);
    cursor(ARROW);
  }
  rect(btnX, btnY, btnW, btnH, 10);
  
  fill(0);
  textSize(22);
  text("再玩一次", width / 2, btnY + btnH / 2);
  pop();
}

function createExplosion(x, y, col) {
  let numParticles = 15; 
  for (let i = 0; i < numParticles; i++) {
    particles.push(new Particle(x, y, col));
  }
}

function mousePressed() {
  if (gameState === "START") {
    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      startGame();
    }
  } else if (gameState === "PLAY") {
    let centerX = width / 2;
    let centerY = height / 2;
    let angle = atan2(mouseY - centerY, mouseX - centerX);
    bullets.push(new Bullet(centerX, centerY, angle));
  } else if (gameState === "END") {
    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      resetGame();
    }
  }
}

function drawUI() {
  textAlign(LEFT, TOP);
  textSize(24);
  noStroke();
  fill('#fff1e6');
  text("⏱️ 剩餘時間: " + gameTimer + " 秒", 20, 20);
  fill('#bee1e6');
  text("🏆 目前得分: " + score + " 分", 20, 55);
}

function startGame() {
  gameState = "PLAY";
  gameStartTime = millis();
  lastSpawnTime = millis();
  score = 0;
  monsters = [];
  bullets = [];
  particles = []; 
  
  for (let i = 0; i < NUM_INITIAL_MONSTERS; i++) {
    spawnInitialMonster();
  }
}

function resetGame() {
  startGame();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function spawnInitialMonster() {
  let x = random(width);
  let y = random(height);
  while (dist(x, y, width / 2, height / 2) < 150) {
    x = random(width);
    y = random(height);
  }
  let size = random(60, 90); 
  let col = random(colors);
  monsters.push(new Monster(x, y, size, col));
}

function spawnCornerMonster() {
  let corner = floor(random(4));
  let size = random(60, 90);
  let r = size / 2;
  let x, y;
  
  if (corner === 0) { x = r; y = r; }              
  else if (corner === 1) { x = width - r; y = r; } 
  else if (corner === 2) { x = r; y = height - r; }
  else { x = width - r; y = height - r; }          

  let col = random(colors);
  monsters.push(new Monster(x, y, size, col));
}

function drawCuteStar(r) {
  let n = 5;
  let angle = TWO_PI / n;
  let outPoints = [];
  let inPoints = [];
  let rOut = r;
  let rIn = r * 0.45; 
  
  for (let i = 0; i < n; i++) {
    let a = i * angle - HALF_PI;
    outPoints.push({ x: cos(a) * rOut, y: sin(a) * rOut });
    let aIn = a + angle / 2;
    inPoints.push({ x: cos(aIn) * rIn, y: sin(aIn) * rIn });
  }
  
  beginShape();
  vertex(outPoints[0].x, outPoints[0].y);
  for (let i = 0; i < n; i++) {
    let nextI = (i + 1) % n;
    bezierVertex(inPoints[i].x, inPoints[i].y, inPoints[i].x, inPoints[i].y, outPoints[nextI].x, outPoints[nextI].y);
  }
  endShape(CLOSE);
}

class Particle {
  constructor(x, y, col) {
    this.x = x;
    this.y = y;
    this.color = col;
    this.size = random(10, 25); 
    this.velocity = p5.Vector.random2D().mult(random(3, 7));
    this.alpha = 255; 
    this.fadeSpeed = random(6, 12); 
  }

  update() {
    this.x += this.velocity.x;
    this.y += this.velocity.y;
    this.alpha -= this.fadeSpeed; 
  }

  display() {
    push();
    translate(this.x, this.y);
    let pColor = color(red(this.color), green(this.color), blue(this.color), this.alpha);
    fill(pColor);
    noStroke();
    drawCuteStar(this.size / 2);
    pop();
  }

  isDead() {
    return this.alpha <= 0;
  }
}

class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.speed = 15; 
    this.velocity = p5.Vector.fromAngle(angle).mult(this.speed);
    this.r = 8; 
  }

  update() {
    this.x += this.velocity.x;
    this.y += this.velocity.y;
  }

  display() {
    push();
    noStroke();
    fill('#ff0055'); 
    ellipse(this.x, this.y, this.r * 2, this.r * 2);
    pop();
  }

  scare(monster) {
    let d = dist(this.x, this.y, monster.x, monster.y);
    if (d < 120) {
      monster.isShocked = true;
    }
  }

  isOffscreen() {
    return (this.x < -20 || this.x > width + 20 || this.y < -20 || this.y > height + 20);
  }

  hits(monster) {
    let d = dist(this.x, this.y, monster.x, monster.y);
    return (d < this.r + monster.size * 0.4); 
  }
}

class Monster {
  constructor(x, y, size, col) {
    this.x = x;
    this.y = y;
    this.size = size; 
    this.color = color(col); 
    this.velocity = p5.Vector.random2D().mult(random(2, 4)); 
    
    this.history = [];
    this.maxTrail = 25; 
  }

  update() {
    this.history.push({x: this.x, y: this.y});
    if (this.history.length > this.maxTrail) {
      this.history.shift(); 
    }

    this.x += this.velocity.x;
    this.y += this.velocity.y;

    let radius = this.size * 0.5;
    if (this.x + radius > width) {
      this.x = width - radius;
      this.velocity.x *= -1;
    } else if (this.x - radius < 0) {
      this.x = radius;
      this.velocity.x *= -1;
    }
    
    if (this.y + radius > height) {
      this.y = height - radius;
      this.velocity.y *= -1;
    } else if (this.y - radius < 0) {
      this.y = radius;
      this.velocity.y *= -1;
    }
  }

  display() {
    noStroke();

    for (let i = 0; i < this.history.length; i++) {
      let pos = this.history[i];
      let alpha = map(i, 0, this.history.length, 2, 90);
      let trailColor = color(red(this.color), green(this.color), blue(this.color), alpha);
      
      push();
      translate(pos.x, pos.y);
      fill(trailColor);
      let scaleFactor = map(i, 0, this.history.length, 0.3, 1.0);
      drawCuteStar((this.size / 2) * scaleFactor);
      pop();
    }

    push();
    translate(this.x, this.y);
    fill(this.color);
    drawCuteStar(this.size / 2);

    let rInner = (this.size / 2) * 0.45;
    let angle = atan2(mouseY - this.y, mouseX - this.x);
    let eyeOffsetX = rInner * 0.5;
    let eyeOffsetY = -rInner * 0.15;
    let eyeSize = rInner * 0.5;

    this.drawEye(eyeOffsetX, eyeOffsetY, eyeSize, angle);
    this.drawEye(-eyeOffsetX, eyeOffsetY, eyeSize, angle);

    if (this.isShocked) {
      stroke(0);
      strokeWeight(2.5);
      fill(255);
      ellipse(0, rInner * 0.4, rInner * 0.35, rInner * 0.5); 
    } else {
      noFill();
      stroke(0);
      strokeWeight(2.5);
      strokeCap(ROUND);
      arc(0, rInner * 0.3, rInner * 0.5, rInner * 0.3, 0, PI); 
    }
    pop();
  }

  drawEye(ox, oy, eSize, angle) {
    fill(255);
    noStroke();
    ellipse(ox, oy, eSize, eSize);

    let pupilMaxDist = eSize * 0.22; 
    let pupilX = ox + cos(angle) * pupilMaxDist;
    let pupilY = oy + sin(angle) * pupilMaxDist;
    let pupilSize = eSize * 0.45;

    fill(0);
    ellipse(pupilX, pupilY, pupilSize, pupilSize);
  }
}