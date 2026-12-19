// BEST GUESSES. MechanicDesk doesn't publish its export columns, and no real export has been
// seen yet. Headers that don't match are mapped by the workshop in the wizard, and what they
// confirm is remembered for the next one. Once real samples are in fixtures/mechanicdesk/,
// put the exact headers first in each list.
import type { Category } from '../../types.js';

export interface FieldSpec { field: string; label: string; headers: string[]; }
const f = (field: string, label: string, ...headers: string[]): FieldSpec => ({ field, label, headers });

const customerRef = [f('customerId', 'Customer ID', 'customerid', 'ownerid', 'customernumber', 'customercode'),
  f('customerName', 'Customer name', 'customername', 'customer', 'owner', 'client', 'clientname')];
const vehicleRef = [f('vehicleId', 'Vehicle ID', 'vehicleid'),
  f('rego', 'Plate (rego)', 'rego', 'registration', 'registrationnumber', 'regono', 'plate', 'numberplate', 'licenceplate', 'vehiclerego', 'vehicleregistration')];
const totals = [f('total', 'Total incl. GST', 'totalinclgst', 'totalincgst', 'totalinctax', 'grandtotal', 'total', 'totalamount', 'amount'),
  f('totalEx', 'Total excl. GST', 'totalexgst', 'totalexclgst', 'totalextax', 'subtotal'),
  f('gst', 'GST', 'gst', 'gstamount', 'tax', 'taxamount', 'totalgst', 'totaltax')];

export const FIELDS: Record<Category, FieldSpec[]> = {
  customers: [
    f('externalId', 'Customer ID', 'customerid', 'id', 'customernumber', 'customercode'),
    f('name', 'Full name', 'name', 'customername', 'fullname', 'contactname'),
    f('firstName', 'First name', 'firstname', 'givenname'), f('lastName', 'Last name', 'lastname', 'surname', 'familyname'),
    f('company', 'Company', 'company', 'companyname', 'businessname', 'organisation', 'organization'),
    f('phone', 'Mobile or phone', 'mobile', 'mobilephone', 'mobilenumber', 'phone', 'phonenumber', 'telephone'),
    f('phone2', 'Other phone', 'homephone', 'workphone', 'phone2', 'landline', 'phone'),
    f('email', 'Email', 'email', 'emailaddress'),
    f('address', 'Address', 'address', 'streetaddress', 'address1', 'street', 'postaladdress'),
    f('suburb', 'Suburb', 'suburb', 'address2'), f('city', 'City', 'city', 'town'), f('postcode', 'Postcode', 'postcode', 'postalcode', 'zip'),
    f('notes', 'Notes', 'notes', 'comments', 'note'),
    f('createdDate', 'Created date', 'createddate', 'datecreated', 'created', 'createdat'),
  ],
  vehicles: [
    f('externalId', 'Vehicle ID', 'vehicleid', 'id'), vehicleRef[1],
    f('make', 'Make', 'make', 'vehiclemake'), f('model', 'Model', 'model', 'vehiclemodel'),
    f('year', 'Year', 'year', 'yearofmanufacture', 'manufactureyear', 'buildyear'),
    f('vin', 'VIN', 'vin', 'vinnumber', 'chassisnumber', 'chassis'),
    f('colour', 'Colour', 'colour', 'color'),
    f('odometer', 'Odometer', 'odometer', 'odo', 'kilometres', 'km', 'lastodometer', 'mileage'),
    ...customerRef,
    f('customerPhone', 'Customer phone', 'customerphone', 'customermobile', 'ownerphone'),
    f('customerEmail', 'Customer email', 'customeremail', 'owneremail'),
  ],
  jobs: [
    f('externalId', 'Job ID', 'jobid', 'id'), f('number', 'Job number', 'jobnumber', 'jobno', 'number', 'job'),
    ...vehicleRef, ...customerRef,
    f('dateIn', 'Date in', 'datein', 'jobdate', 'date', 'startdate', 'bookingdate', 'createddate', 'datecreated'),
    f('dateOut', 'Date out', 'dateout', 'completeddate', 'datecompleted', 'finishdate', 'enddate'),
    f('status', 'Status', 'status', 'jobstatus'),
    f('description', 'Description', 'description', 'jobdescription', 'workrequired', 'workdone', 'details', 'notes'),
    f('mechanic', 'Mechanic', 'mechanic', 'technician', 'assignedto', 'mechanics'),
    f('odometer', 'Odometer', 'odometer', 'odo', 'kilometres', 'km', 'mileage'),
  ],
  quotes: [
    f('externalId', 'Quote ID', 'quoteid', 'id'), f('number', 'Quote number', 'quotenumber', 'quoteno', 'number', 'quote'),
    f('date', 'Quote date', 'quotedate', 'date', 'createddate', 'issuedate', 'datecreated'),
    ...vehicleRef, ...customerRef, f('status', 'Status', 'status', 'quotestatus'),
    f('description', 'Description', 'description', 'details', 'notes'), ...totals,
  ],
  invoices: [
    f('externalId', 'Invoice ID', 'invoiceid', 'id'), f('number', 'Invoice number', 'invoicenumber', 'invoiceno', 'number', 'invoice'),
    f('date', 'Invoice date', 'invoicedate', 'date', 'issuedate', 'createddate', 'datecreated'),
    f('jobId', 'Job ID', 'jobid'), f('jobNumber', 'Job number', 'jobnumber', 'jobno', 'job'),
    ...vehicleRef, ...customerRef, f('paidStatus', 'Paid status', 'paidstatus', 'paymentstatus', 'status', 'paid'),
    f('description', 'Description', 'description', 'details', 'notes'), ...totals,
  ],
  invoice_items: [
    f('invoiceId', 'Invoice ID', 'invoiceid'), f('invoiceNumber', 'Invoice number', 'invoicenumber', 'invoiceno', 'invoice'),
    f('description', 'Line description', 'description', 'itemdescription', 'item', 'itemname', 'name'),
    f('qty', 'Quantity', 'qty', 'quantity'), f('unitPrice', 'Unit price', 'unitprice', 'price', 'rate', 'sellprice'),
    f('total', 'Line total', 'total', 'linetotal', 'amount'),
  ],
  inventory: [
    f('externalId', 'Item ID', 'itemid', 'productid', 'inventoryid', 'id'),
    f('sku', 'Part number / SKU', 'sku', 'partnumber', 'partno', 'code', 'stockcode', 'itemcode', 'productcode'),
    f('name', 'Description', 'description', 'name', 'itemname', 'productname', 'partname'),
    f('cost', 'Cost price', 'costprice', 'cost', 'buyprice', 'purchaseprice', 'buy'),
    f('sell', 'Sell price', 'sellprice', 'sell', 'retailprice', 'price', 'unitprice', 'retail'),
    f('qty', 'Quantity on hand', 'qtyonhand', 'quantityonhand', 'onhand', 'stockonhand', 'instock', 'quantity', 'qty', 'soh'),
    f('supplier', 'Supplier', 'supplier', 'suppliername', 'vendor'),
    f('minStock', 'Reorder level', 'minstock', 'reorderlevel', 'minimumstock', 'minqty'),
  ],
  job_types: [
    f('externalId', 'Job type ID', 'jobtypeid', 'id'), f('name', 'Name', 'name', 'jobtype', 'jobtypename', 'title'),
    f('description', 'Description', 'description', 'details'),
    f('price', 'Default price', 'price', 'defaultprice', 'amount', 'totalprice'),
    f('duration', 'Duration (minutes)', 'durationminutes', 'duration', 'minutes'),
    f('hours', 'Duration (hours)', 'estimatedhours', 'hours', 'labourhours'),
  ],
};

/** Each inner list means "at least one of these". */
export const REQUIRED: Record<Category, string[][]> = {
  customers: [['name', 'firstName', 'lastName', 'company']],
  vehicles: [['rego', 'vin']],
  jobs: [['number', 'externalId'], ['dateIn']],
  quotes: [['number', 'externalId'], ['date']],
  invoices: [['number', 'externalId'], ['date']],
  invoice_items: [['invoiceNumber', 'invoiceId'], ['description']],
  inventory: [['name', 'sku']],
  job_types: [['name']],
};
