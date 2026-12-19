Картинки з набору Ninja Adventure (папка "Ninja Adventure - Asset Pack").

Скопіюй 4 файли і перейменуй ось так:

  player/player.png      <- Actor/Character/<герой, напр. Boy>/SpriteSheet.png
  npc/npc.png            <- Actor/Character/<інший персонаж>/SpriteSheet.png
  background/background.png  <- Backgrounds/Tilesets/TilesetFloor.png
  obstacles/obstacles.png  <- Backgrounds/Tilesets/TilesetNature.png

Дерева, камені й квіти гра сама вирізає з obstacles.png, тому папка decor не потрібна.
Поки якоїсь картинки немає, гра малює на її місці кольоровий квадрат.
Темніша трава: зміни GRASS_FRAME у js/main.js на 275.
