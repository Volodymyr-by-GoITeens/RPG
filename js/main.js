// =====================================================
//  RPG на Phaser — графіка з набору Ninja Adventure
// =====================================================

// ----- Налаштування -----
const TILE = 16;         // розмір однієї клітинки в наборі (16×16 пікселів)
const SCALE = 3;         // у скільки разів збільшуємо піксель-арт
const MAP_W = 40;        // ширина світу в клітинках
const MAP_H = 30;        // висота світу в клітинках
const GRASS_FRAME = 264; // номер плитки трави у floor.png (275 — темніша трава)

// Де в nature.png (TilesetNature.png) лежать потрібні картинки: x, y, ширина, висота у пікселях
const NATURE_PARTS = {
  tree:    [0, 0, 32, 32],      // зелене дерево
  rock:    [256, 128, 32, 32],  // сірий камінь
  flower1: [0, 176, 16, 16],    // соняшник
  flower2: [96, 176, 16, 16],   // ромашка
  bush:    [16, 160, 16, 16],   // кущик
};

// У SpriteSheet.png персонажів 4 стовпці: вниз, вгору, вліво, вправо
const DIR_COL = { down: 0, up: 1, left: 2, right: 3 };


// =====================================================
//  Базовий клас для всіх персонажів
// =====================================================
class Character extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, tileX, tileY, texture) {
    // переводимо клітинки в пікселі
    super(scene, tileX * TILE * SCALE, tileY * TILE * SCALE, texture, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(SCALE);
    this.body.setSize(10, 10).setOffset(3, 6); // "ноги" персонажа
    this.direction = 'down';
  }

  // поворот обличчям у потрібний бік
  face(direction) {
    this.direction = direction;
    this.setFrame(DIR_COL[direction]);
  }
}


// =====================================================
//  Головний герой
// =====================================================
class Player extends Character {
  constructor(scene, tileX, tileY) {
    super(scene, tileX, tileY, 'player');
    this.speed = 160;
    this.setCollideWorldBounds(true);

    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys('W,A,S,D');
  }

  update() {
    const k = this.cursors;
    const left  = k.left.isDown  || this.wasd.A.isDown;
    const right = k.right.isDown || this.wasd.D.isDown;
    const up    = k.up.isDown    || this.wasd.W.isDown;
    const down  = k.down.isDown  || this.wasd.S.isDown;

    let vx = 0;
    let vy = 0;
    if (left)  vx = -1;
    if (right) vx = 1;
    if (up)    vy = -1;
    if (down)  vy = 1;

    this.setVelocity(vx, vy);
    this.body.velocity.normalize().scale(this.speed); // однакова швидкість і по діагоналі

    if (vx < 0) this.direction = 'left';
    else if (vx > 0) this.direction = 'right';
    else if (vy < 0) this.direction = 'up';
    else if (vy > 0) this.direction = 'down';

    if (vx !== 0 || vy !== 0) {
      this.anims.play('walk-' + this.direction, true);
    } else {
      this.anims.stop();
      this.face(this.direction);
    }
  }
}


// =====================================================
//  NPC — персонаж, з яким можна поговорити
// =====================================================
class NPC extends Character {
  constructor(scene, tileX, tileY, name, phrase) {
    super(scene, tileX, tileY, 'npc');
    this.name = name;
    this.phrase = phrase;
    this.body.setImmovable(true); // герой не зможе його штовхати
  }

  // чи стоїть герой поруч
  isNear(player) {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    return distance < TILE * SCALE * 1.8;
  }
}


// =====================================================
//  Ігрова сцена
// =====================================================
class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    this.missing = [];
    this.load.on('loaderror', (file) => this.missing.push(file.key));

    // Фон
    this.load.spritesheet('floor', 'assets/background/background.png', { frameWidth: TILE, frameHeight: TILE });
    // Персонажі
    this.load.spritesheet('player', 'assets/player/player.png', { frameWidth: TILE, frameHeight: TILE });
    this.load.spritesheet('npc', 'assets/npc/npc.png', { frameWidth: TILE, frameHeight: TILE });
    // Перешкоди і декор — усе в одному тайлсеті природи
    this.load.image('nature', 'assets/obstacles/obstacles.png');
  }

  create() {
    this.makeFallbacks();

    // вирізаємо з nature.png дерево, камінь, квіти як окремі кадри
    const natureTex = this.textures.get('nature');
    Object.entries(NATURE_PARTS).forEach(([name, [x, y, w, h]]) => {
      natureTex.add(name, 0, x, y, w, h);
    });

    const worldW = MAP_W * TILE * SCALE;
    const worldH = MAP_H * TILE * SCALE;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    // ----- Фон: трава на весь світ -----
    this.add.tileSprite(0, 0, worldW / SCALE, worldH / SCALE, 'floor', GRASS_FRAME)
      .setOrigin(0)
      .setScale(SCALE);

    // ----- Декор (без зіткнень) -----
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(1, MAP_W - 2) * TILE * SCALE;
      const y = Phaser.Math.Between(1, MAP_H - 2) * TILE * SCALE;
      const decor = Phaser.Utils.Array.GetRandom(['flower1', 'flower2', 'bush']);
      this.add.image(x, y, 'nature', decor).setScale(SCALE);
    }

    // ----- Перешкоди -----
    this.obstacles = this.physics.add.staticGroup();
    const trees = [[5, 5], [6, 5], [12, 8], [20, 4], [25, 12], [8, 18], [30, 20], [15, 22], [33, 6]];
    const rocks = [[10, 12], [18, 15], [27, 8], [22, 24], [35, 25]];
    trees.forEach(([x, y]) => this.addObstacle(x, y, 'tree'));
    rocks.forEach(([x, y]) => this.addObstacle(x, y, 'rock'));

    // ----- Анімації ходьби -----
    this.createWalkAnims('player');

    // ----- Персонажі -----
    this.player = new Player(this, 10, 8);
    this.npcs = [
      new NPC(this, 14, 6, 'Старий майстер', 'Вітаю, юний ніндзя! Пройди на схід, там на тебе чекає пригода.'),
      new NPC(this, 24, 18, 'Торговець', 'Скоро в мене з’являться товари. Заходь пізніше!'),
    ];

    // ----- Зіткнення -----
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.player, this.npcs);

    // ----- Камера стежить за героєм -----
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // ----- Діалогове вікно -----
    this.createDialog();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  update() {
    this.player.update();

    const npc = this.npcs.find((n) => n.isNear(this.player));

    if (npc && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      if (this.dialogBox.visible) {
        this.hideDialog();
      } else {
        this.showDialog(npc);
      }
    }

    if (!npc && this.dialogBox.visible) this.hideDialog();

    this.hint.setVisible(!!npc && !this.dialogBox.visible);
  }

  // ---------- допоміжні методи ----------

  addObstacle(tileX, tileY, part) {
    const obj = this.obstacles.create(tileX * TILE * SCALE, tileY * TILE * SCALE, 'nature', part);
    obj.setScale(SCALE).refreshBody();
  }

  createWalkAnims(key) {
    Object.entries(DIR_COL).forEach(([dir, col]) => {
      this.anims.create({
        key: 'walk-' + dir,
        // рядки 0–3 — це кадри ходьби
        frames: this.anims.generateFrameNumbers(key, { frames: [col, col + 4, col + 8, col + 12] }),
        frameRate: 8,
        repeat: -1,
      });
    });
  }

  createDialog() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.dialogBox = this.add.container(0, 0).setScrollFactor(0).setDepth(100).setVisible(false);
    const bg = this.add.rectangle(w / 2, h - 70, w - 40, 110, 0x000000, 0.8).setStrokeStyle(3, 0xffffff);
    this.dialogName = this.add.text(40, h - 118, '', { fontSize: '20px', color: '#ffd166', fontStyle: 'bold' });
    this.dialogText = this.add.text(40, h - 90, '', { fontSize: '18px', color: '#ffffff', wordWrap: { width: w - 80 } });
    this.dialogBox.add([bg, this.dialogName, this.dialogText]);

    this.hint = this.add.text(w / 2, 20, 'Натисни ПРОБІЛ, щоб поговорити', {
      fontSize: '18px', color: '#ffffff', backgroundColor: '#000000aa', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100).setVisible(false);
  }

  showDialog(npc) {
    // NPC повертається до героя
    const dx = this.player.x - npc.x;
    const dy = this.player.y - npc.y;
    if (Math.abs(dx) > Math.abs(dy)) npc.face(dx > 0 ? 'right' : 'left');
    else npc.face(dy > 0 ? 'down' : 'up');

    this.dialogName.setText(npc.name);
    this.dialogText.setText(npc.phrase);
    this.dialogBox.setVisible(true);
  }

  hideDialog() {
    this.dialogBox.setVisible(false);
  }

  // Якщо якоїсь картинки ще немає в папці assets, малюємо замість неї кольоровий квадрат,
  // щоб гра все одно запускалася.
  makeFallbacks() {
    const fallback = {
      floor:  { color: 0x6abe30, cols: 22, rows: 26 },
      player: { color: 0x3b82f6, cols: 4, rows: 7 },
      npc:    { color: 0xf59e0b, cols: 4, rows: 7 },
    };

    this.missing.forEach((key) => {
      if (key === 'nature') {
        this.makeNatureFallback();
        return;
      }
      const f = fallback[key];
      if (!f) return;
      if (this.textures.exists(key)) this.textures.remove(key);

      const g = this.add.graphics();
      for (let r = 0; r < f.rows; r++) {
        for (let c = 0; c < f.cols; c++) {
          const pad = 1;
          g.fillStyle(f.color).fillRect(c * TILE + pad, r * TILE + pad, TILE - pad * 2, TILE - pad * 2);
        }
      }
      g.generateTexture(key, f.cols * TILE, f.rows * TILE);
      g.destroy();

      // ділимо квадрат на кадри, як справжній спрайтшит
      const tex = this.textures.get(key);
      let i = 0;
      for (let r = 0; r < f.rows; r++) {
        for (let c = 0; c < f.cols; c++) {
          tex.add(i++, 0, c * TILE, r * TILE, TILE, TILE);
        }
      }
      console.warn('Немає картинки для "' + key + '", поки що показую квадрат.');
    });
  }

  // запасний варіант для nature.png: кольорові квадрати на місцях дерева, каменя, квітів
  makeNatureFallback() {
    if (this.textures.exists('nature')) this.textures.remove('nature');
    const colors = { tree: 0x166534, rock: 0x78716c, flower1: 0xfacc15, flower2: 0xffffff, bush: 0x4d7c0f };
    const g = this.add.graphics();
    Object.entries(NATURE_PARTS).forEach(([name, [x, y, w, h]]) => {
      g.fillStyle(colors[name]).fillRect(x + 2, y + 2, w - 4, h - 4);
    });
    g.generateTexture('nature', 384, 336);
    g.destroy();
    console.warn('Немає картинки для "nature", поки що показую квадрати.');
  }
}


// =====================================================
//  Запуск гри
// =====================================================
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  pixelArt: true, // піксель-арт без розмиття
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scene: [GameScene],
};

new Phaser.Game(config);
