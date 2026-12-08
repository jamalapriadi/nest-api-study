import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomerAddressesController } from './customer-addresses.controller.js';
import { CustomerAddressesService } from './customer-addresses.service.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';
import { CustomerAddress } from './entities/customer-address.entity.js';
import { Customer } from './entities/customer.entity.js';

/**
 * Modul NestJS yang membungkus seluruh fitur manajemen pelanggan (Customer)
 * dan alamat pelanggan (CustomerAddress).
 */
@Module({
  // Mendaftarkan entitas Customer & CustomerAddress agar repository-nya bisa di-inject
  imports: [TypeOrmModule.forFeature([Customer, CustomerAddress])],
  // Daftar controller yang menangani HTTP request pada modul ini
  controllers: [CustomersController, CustomerAddressesController],
  // Daftar service (provider) yang berisi logika bisnis modul ini
  providers: [CustomersService, CustomerAddressesService],
  // Mengekspor TypeOrmModule agar modul lain (seperti OrdersModule) bisa mengakses repository Customer
  exports: [TypeOrmModule],
})
export class CustomersModule {}
