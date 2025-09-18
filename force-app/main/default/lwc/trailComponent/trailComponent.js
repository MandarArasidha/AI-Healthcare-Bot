import { LightningElement,track ,wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import orders_stock from '@salesforce/resourceUrl/orders_stock';
import Medicine from '@salesforce/resourceUrl/Medicine';

import getCustomerDetails from '@salesforce/apex/DiagnosisController.getCustomerDetails';
import getDoctors from '@salesforce/apex/DiagnosisController.getDoctors';

export default class TrailComponent extends NavigationMixin(LightningElement) {

    @track customerDetail = null;
    @track firstName = null;
    @track doctors;
    @track error;


    @wire(getDoctors)
    wiredDoctors({ error, data }) {
        if(data) {
            this.doctors = data;
            this.error = undefined;
        } else if(error) {
            this.error = error.body ? error.body.message : error.message;
            this.doctors = undefined;
        }
    }

    imgMed = Medicine;
    imgOrder = orders_stock;  

    mapMarkers = [
  {
    location: {
      Street: 'Aissms Ioit, Kenedy road, near RTO office',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      PostalCode: '411001'
    },
    title: 'Vending Machine',
    description: ''
  },
  {
    location: {
      Street: 'Shakuntal, Maharshi nagar',
      City: 'Pune',
      State: 'Maharashtra',
      Country: 'India',
      PostalCode: '411037'
    },
    title: 'My location',
    description: ''
  }
];

    connectedCallback() {
        getCustomerDetails()
        .then(cust => {
            this.customerDetail = cust;
            if(cust){
                this.firstName = cust.Name__c ? cust.Name__c.split(' ')[0] : '';
                
            }

        })
        .catch(error =>{

        });
    }

    handleNavigate() {
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: 'a0HIS00000025922AA', // put your Order Id here
                objectApiName: 'customer__c',
                actionName: 'view'
            }
        });
    }

    navigateToOrder(){
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes:{
                objectApiName: 'Order__c',
                actionName: 'list'
            },
            state: {
                filterName: 'All' // or your saved list view API name
            }

            
        });
    }
    navigateToMedicines() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Medicine__c', // Your custom object API name
                actionName: 'list'
            },
            state: {
                filterName: 'All' // or your saved list view API name
            }
        });
    }

}