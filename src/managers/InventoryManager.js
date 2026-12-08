/**
 * InventoryManager - 플레이어 인벤토리 관리
 */
export class InventoryManager {
  constructor(player) {
    this.player = player;
    
    // 인벤토리 슬롯 (48개)
    this.slots = new Array(48).fill(null);
    this.maxSlots = 48;
    
    // 장비 슬롯
    this.equipment = {
      weapon: null,
      helmet: null,
      armor: null,
      gloves: null,
      boots: null,
      necklace: null,
      ring1: null,
      ring2: null,
      belt: null
    };
    
    // 퀵슬롯 (3개)
    this.quickSlots = [null, null, null];
  }

  /**
   * 아이템 추가
   */
  // Atomic capacity check: a rejected pickup never mutates the inventory.
  canAddItem(item) {
    if (!item || !Number.isSafeInteger(item.quantity) || item.quantity <= 0) return false;
    const limit = item.stackable ? Math.max(1, item.maxStack || 1) : 1;
    let space = 0;
    for (const slot of this.slots) {
      if (!slot) space += limit;
      else if (item.stackable && slot.stackable && slot.id === item.id) space += Math.max(0, limit - slot.quantity);
      if (space >= item.quantity) return true;
    }
    return false;
  }

  addItem(item, { countForQuest = true } = {}) {
    if (!this.canAddItem(item)) return false;
    let remaining = item.quantity;
    const limit = item.stackable ? Math.max(1, item.maxStack || 1) : 1;
    if (item.stackable) {
      for (const slot of this.slots) {
        if (!remaining) break;
        if (!slot || !slot.stackable || slot.id !== item.id) continue;
        const added = Math.min(remaining, Math.max(0, limit - slot.quantity));
        slot.quantity += added;
        remaining -= added;
      }
    }
    for (let i = 0; i < this.maxSlots && remaining; i++) {
      if (this.slots[i] !== null) continue;
      const copy = item.clone();
      copy.quantity = Math.min(remaining, limit);
      this.slots[i] = copy;
      remaining -= copy.quantity;
    }
    if (countForQuest && this.player.questManager) this.player.questManager.updateProgress('collect', item.id, item.quantity);
    return true;
  }

  /**
   * 아이템 제거 (슬롯 인덱스로)
   */
  removeItem(slotIndexOrItemId, quantity = 1) {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return false;
    // itemId로 전달된 경우 (문자열)
    if (typeof slotIndexOrItemId === 'string') {
      return this.removeItemById(slotIndexOrItemId, quantity);
    }
    
    // 슬롯 인덱스로 전달된 경우 (숫자)
    const slotIndex = slotIndexOrItemId;
    if (slotIndex < 0 || slotIndex >= this.maxSlots) return false;
    
    const item = this.slots[slotIndex];
    if (!item) return false;
    
    // quantity가 undefined인 경우 1로 설정 (장비 등)
    if (item.quantity === undefined) {
      item.quantity = 1;
    }
    
    if (item.quantity <= quantity) {
      // 전체 제거
      this.slots[slotIndex] = null;
      this.quickSlots = this.quickSlots.map(index => index === slotIndex ? null : index);
      console.log(`[Inventory] ${item.name} 제거`);
    } else {
      // 일부 제거
      item.quantity -= quantity;
      console.log(`[Inventory] ${item.name} x${quantity} 제거 (남은 수량: ${item.quantity})`);
    }
    
    return true;
  }
  
  /**
   * 아이템 제거 (아이템 ID로)
   */
  removeItemById(itemId, quantity = 1) {
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || !this.hasItem(itemId, quantity)) return false;
    let remaining = quantity;
    
    for (let i = 0; i < this.maxSlots; i++) {
      const item = this.slots[i];
      if (item && item.id === itemId) {
        const removeAmount = Math.min(item.quantity, remaining);
        
        if (item.quantity <= removeAmount) {
          this.slots[i] = null;
          this.quickSlots = this.quickSlots.map(index => index === i ? null : index);
        } else {
          item.quantity -= removeAmount;
        }
        
        remaining -= removeAmount;
        
        if (remaining <= 0) {
          console.log(`[Inventory] ${itemId} x${quantity} 제거 완료`);
          return true;
        }
      }
    }
    
    if (remaining > 0) {
      console.warn(`[Inventory] ${itemId}이(가) 부족합니다. (필요: ${quantity}, 부족: ${remaining})`);
      return false;
    }
    
    return true;
  }

  /**
   * 아이템 사용
   */
  useItem(slotIndex) {
    if (slotIndex < 0 || slotIndex >= this.maxSlots) return false;
    
    const item = this.slots[slotIndex];
    if (!item) return false;
    
    // 장비 아이템인 경우 착용
    if (item.type === 'weapon' || item.type === 'helmet' || item.type === 'armor' || 
        item.type === 'gloves' || item.type === 'boots' || item.type === 'necklace' || 
        item.type === 'ring' || item.type === 'belt') {
      return this.equipItem(slotIndex);
    }
    
    // 소모품만 사용 가능
    if (item.type !== 'consumable') {
      console.log(`[Inventory] ${item.name}은(는) 사용할 수 없습니다.`);
      return false;
    }
    
    // 아이템 효과 적용
    const success = item.use(this.player);
    
    if (success) {
      // 사용 성공 시 수량 감소
      this.removeItem(slotIndex, 1);
      return true;
    }
    
    return false;
  }
  
  /**
   * 장비 착용
   */
  equipItem(slotIndex) {
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= this.maxSlots) return false;
    const item = this.slots[slotIndex];
    const manager = this.player.equipment;
    if (!item || !manager || typeof item.getEnhancedStats !== 'function' || this.player.level < item.level) return false;
    const old = manager.equip(item);
    if (!Object.values(manager.slots).includes(item)) return false;
    this.slots[slotIndex] = old || null;
    return true;
  }

  /**
   * 아이템 이동
   */
  moveItem(fromSlot, toSlot) {
    if (fromSlot < 0 || fromSlot >= this.maxSlots) return false;
    if (toSlot < 0 || toSlot >= this.maxSlots) return false;
    if (fromSlot === toSlot) return false;
    
    const fromItem = this.slots[fromSlot];
    const toItem = this.slots[toSlot];
    
    if (!fromItem) return false;
    
    // 대상 슬롯이 비어있으면 이동
    if (!toItem) {
      this.slots[toSlot] = fromItem;
      this.slots[fromSlot] = null;
      this.quickSlots = this.quickSlots.map(i => i === fromSlot ? toSlot : i);
      console.log(`[Inventory] 슬롯 ${fromSlot} → ${toSlot} 이동`);
      return true;
    }
    
    // 같은 아이템이면 스택 시도
    if (fromItem.id === toItem.id && fromItem.stackable) {
      if (toItem.quantity + fromItem.quantity <= toItem.maxStack) {
        toItem.quantity += fromItem.quantity;
        this.slots[fromSlot] = null;
        this.quickSlots = this.quickSlots.map(i => i === fromSlot ? toSlot : i);
        console.log(`[Inventory] 스택 병합 완료`);
        return true;
      }
    }
    
    // 아이템 교환
    this.slots[fromSlot] = toItem;
    this.slots[toSlot] = fromItem;
    this.quickSlots = this.quickSlots.map(i => i === fromSlot ? toSlot : i === toSlot ? fromSlot : i);
    console.log(`[Inventory] 슬롯 ${fromSlot} ↔ ${toSlot} 교환`);
    return true;
  }

  /**
   * 퀵슬롯에 아이템 등록
   */
  setQuickSlot(slotIndex, quickSlotIndex) {
    if (slotIndex < 0 || slotIndex >= this.maxSlots) return false;
    if (quickSlotIndex < 0 || quickSlotIndex >= 3) return false;
    
    const item = this.slots[slotIndex];
    if (!item) return false;
    
    // 소모품만 퀵슬롯 등록 가능
    if (item.type !== 'consumable') {
      console.log('[Inventory] 소모품만 퀵슬롯에 등록할 수 있습니다.');
      return false;
    }
    
    this.quickSlots[quickSlotIndex] = slotIndex;
    console.log(`[Inventory] ${item.name}을(를) 퀵슬롯 ${quickSlotIndex + 1}에 등록`);
    return true;
  }

  /**
   * 퀵슬롯 아이템 사용
   */
  useQuickSlot(quickSlotIndex) {
    if (quickSlotIndex < 0 || quickSlotIndex >= 3) return false;
    
    const slotIndex = this.quickSlots[quickSlotIndex];
    if (slotIndex === null) {
      console.log('[Inventory] 퀵슬롯이 비어있습니다.');
      return false;
    }
    
    return this.useItem(slotIndex);
  }

  /**
   * 특정 아이템 개수 확인
   */
  getItemCount(itemId) {
    let count = 0;
    this.slots.forEach(item => {
      if (item && item.id === itemId) {
        count += item.quantity;
      }
    });
    return count;
  }

  /**
   * 특정 아이템 보유 여부
   */
  hasItem(itemId, quantity = 1) {
    return this.getItemCount(itemId) >= quantity;
  }

  /**
   * 빈 슬롯 개수
   */
  getEmptySlotCount() {
    return this.slots.filter(slot => slot === null).length;
  }

  /**
   * 인벤토리 정렬
   */
  sort() {
    // null이 아닌 아이템만 추출
    const quickItems = this.quickSlots.map(i => i === null ? null : this.slots[i]);
    const items = this.slots.filter(item => item !== null);
    
    // 타입별, 이름별 정렬
    items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type.localeCompare(b.type);
      }
      return a.name.localeCompare(b.name);
    });
    
    // 슬롯 초기화 후 재배치
    this.slots.fill(null);
    items.forEach((item, index) => {
      this.slots[index] = item;
    });
    
    this.quickSlots = quickItems.map(item => item && items.includes(item) ? items.indexOf(item) : null);
    console.log('[Inventory] 인벤토리 정렬 완료');
  }

  /**
   * 퀵슬롯 해제
   */
  clearQuickSlot(quickSlotIndex) {
    if (quickSlotIndex < 0 || quickSlotIndex >= 3) return;
    
    this.quickSlots[quickSlotIndex] = null;
    console.log(`[Inventory] 퀵슬롯 ${quickSlotIndex + 1} 해제`);
  }
}
