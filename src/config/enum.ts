/**
 * Enum status pesanan (Order) sepanjang siklus transaksi.
 * Digunakan pada entity Order dan validasi DTO agar nilai status selalu konsisten.
 */
export enum OrderStatus {
  /** Pesanan baru dibuat dan belum dibayar */
  PENDING = 'pending',
  /** Pesanan sudah dibayar oleh pelanggan */
  PAID = 'paid',
  /** Pesanan sedang diproses/dikemas */
  PROCESSING = 'processing',
  /** Pesanan sudah dikirim melalui kurir */
  SHIPPED = 'shipped',
  /** Pesanan telah diterima dan transaksi selesai */
  COMPLETED = 'completed',
  /** Pesanan dibatalkan */
  CANCELLED = 'cancelled',
}

/**
 * Enum status pembayaran (Payment) untuk mencatat kondisi transaksi pembayaran.
 */
export enum PaymentStatus {
  /** Menunggu pembayaran diselesaikan */
  PENDING = 'pending',
  /** Pembayaran berhasil diverifikasi */
  PAID = 'paid',
  /** Pembayaran gagal atau ditolak */
  FAILED = 'failed',
  /** Dana pembayaran telah dikembalikan (refund) */
  REFUNDED = 'refunded',
}

/**
 * Enum status pengiriman (Shipment) untuk melacak progres paket pesanan.
 */
export enum ShipmentStatus {
  /** Pengiriman belum diproses atau menunggu penjemputan kurir */
  PENDING = 'pending',
  /** Paket sedang dalam perjalanan menuju alamat tujuan */
  SHIPPED = 'shipped',
  /** Paket sudah diterima oleh pelanggan */
  DELIVERED = 'delivered',
  /** Paket dikembalikan (retur) ke pengirim */
  RETURNED = 'returned',
}