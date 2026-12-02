/**
 * Payment Gateway Customer Service
 * Handles customer creation across different payment gateways
 */

import { StripeIntegration } from './stripeIntegration.js';
import { RazorpayIntegration } from './razorpayIntegration.js';

class PaymentGatewayCustomerService {
  constructor() {
    this.stripeIntegration = new StripeIntegration();
    this.razorpayIntegration = new RazorpayIntegration();
  }

  /**
   * Create customer in the specified payment gateway
   * @param {string} gateway - Payment gateway type (STRIPE, RAZORPAY)
   * @param {Object} organizationData - Organization data for customer creation
   * @returns {Object} Result with success/failure and customer details
   */
  async createCustomer(gateway, organizationData) {
    const { name, email, domain, country, countryCode } = organizationData;

    try {
      switch (gateway) {
        case 'STRIPE':
          return await this.createStripeCustomer({
            name,
            email,
            domain,
            country,
            countryCode
          });

        case 'RAZORPAY':
          return await this.createRazorpayCustomer({
            name,
            email,
            domain,
            country,
            countryCode
          });

        case 'PAYPAL':
          // PayPal doesn't require pre-customer creation in most cases
          return {
            success: true,
            customerId: null,
            message: 'PayPal customers are created during transaction'
          };

        case 'BANK_TRANSFER':
          // Bank transfer doesn't require customer creation
          return {
            success: true,
            customerId: null,
            message: 'Bank transfer does not require customer creation'
          };

        default:
          return {
            success: false,
            error: `Unsupported payment gateway: ${gateway}`
          };
      }
    } catch (error) {
      console.error(`Failed to create customer for ${gateway}:`, error);
      return {
        success: false,
        error: error.message || `Failed to create customer in ${gateway}`
      };
    }
  }

  /**
   * Create Stripe customer
   */
  async createStripeCustomer({ name, email, domain, country, countryCode }) {
    if (!this.stripeIntegration.isAvailable()) {
      return {
        success: false,
        error: 'Stripe is not configured'
      };
    }

    const customerData = {
      email,
      name,
      description: `Organization: ${name} (${domain})`,
      metadata: {
        organization_domain: domain,
        organization_country: country,
        organization_country_code: countryCode,
        created_via: 'admin_verification'
      }
    };

    return await this.stripeIntegration.createCustomer(customerData);
  }

  /**
   * Create Razorpay customer
   */
  async createRazorpayCustomer({ name, email, domain, country, countryCode }) {
    if (!this.razorpayIntegration.isAvailable()) {
      return {
        success: false,
        error: 'Razorpay is not configured'
      };
    }

    const customerData = {
      name,
      email,
      fail_existing: false, // Don't fail if customer exists
      notes: {
        organization_domain: domain,
        organization_country: country,
        organization_country_code: countryCode,
        created_via: 'admin_verification'
      }
    };

    return await this.razorpayIntegration.createCustomer(customerData);
  }

  /**
   * Get customer from the specified gateway
   */
  async getCustomer(gateway, customerId) {
    if (!customerId) {
      return { success: false, error: 'Customer ID is required' };
    }

    try {
      switch (gateway) {
        case 'STRIPE':
          if (!this.stripeIntegration.isAvailable()) {
            return { success: false, error: 'Stripe is not configured' };
          }
          return await this.stripeIntegration.getCustomer(customerId);

        case 'RAZORPAY':
          if (!this.razorpayIntegration.isAvailable()) {
            return { success: false, error: 'Razorpay is not configured' };
          }
          return await this.razorpayIntegration.getCustomer(customerId);

        default:
          return {
            success: false,
            error: `Unsupported payment gateway: ${gateway}`
          };
      }
    } catch (error) {
      console.error(`Failed to get customer from ${gateway}:`, error);
      return {
        success: false,
        error: error.message || `Failed to get customer from ${gateway}`
      };
    }
  }

  /**
   * Update customer in the specified gateway
   */
  async updateCustomer(gateway, customerId, updateData) {
    if (!customerId) {
      return { success: false, error: 'Customer ID is required' };
    }

    try {
      switch (gateway) {
        case 'STRIPE':
          if (!this.stripeIntegration.isAvailable()) {
            return { success: false, error: 'Stripe is not configured' };
          }
          return await this.stripeIntegration.updateCustomer({
            customerId,
            ...updateData
          });

        case 'RAZORPAY':
          if (!this.razorpayIntegration.isAvailable()) {
            return { success: false, error: 'Razorpay is not configured' };
          }
          // Razorpay update implementation would go here
          return {
            success: false,
            error: 'Razorpay customer update not implemented yet'
          };

        default:
          return {
            success: false,
            error: `Unsupported payment gateway: ${gateway}`
          };
      }
    } catch (error) {
      console.error(`Failed to update customer in ${gateway}:`, error);
      return {
        success: false,
        error: error.message || `Failed to update customer in ${gateway}`
      };
    }
  }

  /**
   * Check if a payment gateway is available
   */
  isGatewayAvailable(gateway) {
    switch (gateway) {
      case 'STRIPE':
        return this.stripeIntegration.isAvailable();
      case 'RAZORPAY':
        return this.razorpayIntegration.isAvailable();
      case 'PAYPAL':
      case 'BANK_TRANSFER':
        return true; // These don't require configuration check
      default:
        return false;
    }
  }

  /**
   * Get available payment gateways
   */
  getAvailableGateways() {
    const gateways = [];
    
    if (this.stripeIntegration.isAvailable()) {
      gateways.push('STRIPE');
    }
    
    if (this.razorpayIntegration.isAvailable()) {
      gateways.push('RAZORPAY');
    }
    
    // PayPal and Bank Transfer are always available
    gateways.push('PAYPAL', 'BANK_TRANSFER');
    
    return gateways;
  }
}

export { PaymentGatewayCustomerService };
