class Player {
  constructor({x, y, score, id}) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
    this.radius = 20;
    this.movePlayer = this.movePlayer.bind(this);
    this.collision = this.collision.bind(this);
    this.calculateRank = this.calculateRank.bind(this);
  }

  movePlayer(dir, speed) {
    if (dir === "up") {
        this.y -= speed;
    } else if (dir === 'down') {
        this.y += speed;
    } else if (dir === 'right') {
        this.x += speed;
    } else if (dir === 'left') {
        this.x -= speed;
    }
  }

  collision(item) {
    const dx = item.x - this.x;
    const dy = item.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // If the distance is less than the sum of the radii, they are colliding
    return distance < this.radius + item.radius ? true : false;
  }

  calculateRank(arr) {
    let arrSorted = Array.from(arr);
    arrSorted.sort((a,b) => b.score - a.score);
    const rank = arrSorted.findIndex(player => player.id === this.id);
    return `Rank: ${rank + 1}/${arrSorted.length}`
  }
}

export default Player;
