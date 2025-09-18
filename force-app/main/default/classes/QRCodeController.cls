public with sharing class QRCodeController {
	@future(callout=true)
    public static void IntegrateQrcode(Id medicineId, Id orderId){
        
        Http http = new Http();
        httpRequest req = new httpRequest();
        
        medicine__c med = [SELECT Id FROM Medicine__c WHERE Id =: medicineId LIMIT 1];
        
        Order__c odrImg = [SELECT Id, QR_Code_Image__c from Order__c WHERE Id =:orderId LIMIT 1];
        system.debug('odrImg--'+odrImg);
        String text = (Id) med.Id;
        system.debug('medicineId--'+med);
        //Your Qr code GEnerator API Here
        req.setEndpoint('https://api.qr-code-generator.com/v1/create?access-token=');
        req.setMethod('POST');
        req.setHeader('content-Type','application/json');
        //req.setHeader('Accept','image/jpeg');
        
        Map<String,Object> body = new Map<String,Object>{
            'frame_name' => 'no-frame',
            'qr_code_text' => text,
            'image_format' => 'PNG'    
        };
            
        
        req.setBody(JSON.serialize(body));
        
        
        httpResponse resp = http.send(req);
        if(resp.getStatusCode() == 200){
            
            blob qrImage  = resp.getBodyAsBlob();
            odrImg.QR_Code_Image__c = EncodingUtil.base64Encode(qrImage);
            System.debug('YAY--> we got Our QR CODE JPG'+resp.getBody());
            update odrImg;
        }else {
            System.debug('Facing error Generating QR'+resp.getStatusCode()+'-'+resp.getBody());
        }
        
    }
    
    @AuraEnabled(Cacheable=true)
    public static String getOrderQrImage(Id orderId){
        	Order__c odr = [SELECT QR_Code_Image__c FROM Order__c WHERE Id =: orderId];
        return odr.QR_Code_Image__c;
    }
    
}